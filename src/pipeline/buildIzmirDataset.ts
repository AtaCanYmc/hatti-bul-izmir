import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildEshotSnapshotSlice, type EshotGtfsFiles } from "../adapters/eshot/index.js";
import {
  buildIzbanSnapshotSlice,
  type IzbanApiDistance,
  type IzbanApiScheduleRow,
  type IzbanApiStation,
} from "../adapters/izban/index.js";
import { buildMetroSnapshotSlice, type MetroGtfsFiles } from "../adapters/metro/index.js";
import { buildTramvaySnapshotSlice, type TramvayGtfsFiles } from "../adapters/tramvay/index.js";
import {
  buildVapurSnapshotSlice,
  type VapurApiDay,
  type VapurApiPier,
  type VapurPairDaySchedule,
} from "../adapters/vapur/index.js";
import {
  BUNDLE_SCHEMA_VERSION,
  buildDatasetBundle,
  computeSnapshotSha256,
  type DatasetBundle,
} from "../bundle/index.js";
import { buildTransportGraph, validateTransportGraph } from "../graph/index.js";
import { applyCuratedTransfers, type CuratedTransferRegistry } from "../transfers/index.js";
import type { SourceProvenance, TransitMode } from "../transit-schema/index.js";

export interface BuildIzmirMultiModalOptions {
  /** Root directory containing metro/, tramvay/, izban/, vapur/, eshot/ folders. Defaults to data/sources/izmir. */
  sourcesRoot?: string;
  /** Path to curated transfer registry JSON. Defaults to data/transfers/izmir-transfers.json. */
  transfersPath?: string;
  datasetVersion?: string;
  generatedAt?: string;
  transformationVersion?: string;
  includeUnverifiedTransfers?: boolean;
}

function sha256Strings(parts: readonly string[]): string {
  const hash = createHash("sha256");
  for (const part of parts) {
    hash.update(part);
  }
  return hash.digest("hex");
}

function loadGtfsFiles(dir: string): MetroGtfsFiles & TramvayGtfsFiles {
  return {
    agency: readFileSync(resolve(dir, "agency.txt"), "utf8"),
    stops: readFileSync(resolve(dir, "stops.txt"), "utf8"),
    routes: readFileSync(resolve(dir, "routes.txt"), "utf8"),
    trips: readFileSync(resolve(dir, "trips.txt"), "utf8"),
    stopTimes: readFileSync(resolve(dir, "stop_times.txt"), "utf8"),
    calendar: readFileSync(resolve(dir, "calendar.txt"), "utf8"),
    calendarDates: readFileSync(resolve(dir, "calendar_dates.txt"), "utf8"),
    feedInfo: readFileSync(resolve(dir, "feed_info.txt"), "utf8"),
  };
}

function loadEshotFiles(dir: string): EshotGtfsFiles {
  return {
    agency: readFileSync(resolve(dir, "agency.txt"), "utf8"),
    stops: readFileSync(resolve(dir, "stops.txt"), "utf8"),
    routes: readFileSync(resolve(dir, "routes.txt"), "utf8"),
    trips: readFileSync(resolve(dir, "trips.txt"), "utf8"),
    stopTimes: readFileSync(resolve(dir, "stop_times.txt"), "utf8"),
    calendar: readFileSync(resolve(dir, "calendar.txt"), "utf8"),
    shapes: readFileSync(resolve(dir, "shapes.txt"), "utf8"),
  };
}

/**
 * Reproducible offline ingestion pipeline that builds a versioned 5-mode İzmir DatasetBundle
 * (Metro, Tramvay, İZBAN, Vapur, ESHOT) from authoritative local source snapshots.
 * Computes real SHA-256 provenance hashes and never fabricates connections or verification states.
 */
export function buildIzmirMultiModalBundle(
  options: BuildIzmirMultiModalOptions = {},
): DatasetBundle {
  const root = options.sourcesRoot ?? resolve(process.cwd(), "data/sources/izmir");
  const datasetVersion = options.datasetVersion ?? "2026.12.22-izmir-m14";
  const generatedAt = options.generatedAt ?? "2026-12-21T10:00:00.000Z";

  const metroGtfs = loadGtfsFiles(resolve(root, "metro"));
  const metroProv: SourceProvenance = {
    sourceId: "izmir-metro-gtfs",
    url: "https://www.izmirmetro.com.tr/gtfs/rail-metro-gtfs.zip",
    publisher: "İzmir Metro A.Ş.",
    licenseId: "Izmir-Metropolitan-Municipality-License",
    licenseUrl: "http://acikveri.bizizmir.com/tr/license",
    fetchedAt: generatedAt,
    upstreamLastModified: null,
    sha256: sha256Strings(Object.values(metroGtfs)),
  };
  const metroSlice = buildMetroSnapshotSlice({ gtfs: metroGtfs, gtfsProvenance: metroProv });

  const tramGtfs = loadGtfsFiles(resolve(root, "tramvay"));
  const tramProv: SourceProvenance = {
    sourceId: "izmir-tramvay-gtfs",
    url: "https://www.tramizmir.com/gtfs/rail-tramizmir-gtfs.zip",
    publisher: "Tram İzmir",
    licenseId: "Izmir-Metropolitan-Municipality-License",
    licenseUrl: "http://acikveri.bizizmir.com/tr/license",
    fetchedAt: generatedAt,
    upstreamLastModified: null,
    sha256: sha256Strings(Object.values(tramGtfs)),
  };
  const tramSlice = buildTramvaySnapshotSlice({ gtfs: tramGtfs, gtfsProvenance: tramProv });

  const izbanStationsRaw = readFileSync(resolve(root, "izban/stations.json"), "utf8");
  const izbanDistancesRaw = readFileSync(resolve(root, "izban/distances.json"), "utf8");
  const izbanSchedulesRaw = readFileSync(resolve(root, "izban/schedules-sample.json"), "utf8");
  const izbanProv: SourceProvenance = {
    sourceId: "izmir-izban-openapi",
    url: "https://openapi.izmir.bel.tr/api/izban",
    publisher: "İZBAN A.Ş. / İzmir Büyükşehir Belediyesi",
    licenseId: "Izmir-Metropolitan-Municipality-License",
    licenseUrl: "http://acikveri.bizizmir.com/tr/license",
    fetchedAt: generatedAt,
    upstreamLastModified: null,
    sha256: sha256Strings([izbanStationsRaw, izbanDistancesRaw, izbanSchedulesRaw]),
  };
  const izbanSlice = buildIzbanSnapshotSlice({
    stations: JSON.parse(izbanStationsRaw) as IzbanApiStation[],
    distances: JSON.parse(izbanDistancesRaw) as IzbanApiDistance[],
    schedulesByPair: JSON.parse(izbanSchedulesRaw) as Record<string, IzbanApiScheduleRow[]>,
    stationsProvenance: izbanProv,
  });

  const vapurPiersRaw = readFileSync(resolve(root, "vapur/piers.json"), "utf8");
  const vapurDaysRaw = readFileSync(resolve(root, "vapur/days.json"), "utf8");
  const vapurSchedulesRaw = readFileSync(resolve(root, "vapur/schedules-sample.json"), "utf8");
  const vapurProv: SourceProvenance = {
    sourceId: "izmir-vapur-openapi",
    url: "https://openapi.izmir.bel.tr/api/izdeniz",
    publisher: "İZDENİZ A.Ş. / İzmir Büyükşehir Belediyesi",
    licenseId: "Izmir-Metropolitan-Municipality-License",
    licenseUrl: "http://acikveri.bizizmir.com/tr/license",
    fetchedAt: generatedAt,
    upstreamLastModified: null,
    sha256: sha256Strings([vapurPiersRaw, vapurDaysRaw, vapurSchedulesRaw]),
  };
  const vapurSlice = buildVapurSnapshotSlice({
    piers: JSON.parse(vapurPiersRaw) as VapurApiPier[],
    operatingDays: JSON.parse(vapurDaysRaw) as VapurApiDay[],
    schedules: JSON.parse(vapurSchedulesRaw) as VapurPairDaySchedule[],
    piersProvenance: vapurProv,
  });

  const eshotGtfs = loadEshotFiles(resolve(root, "eshot"));
  const eshotProv: SourceProvenance = {
    sourceId: "izmir-eshot-gtfs",
    url: "https://acikveri.bizizmir.com/",
    publisher: "ESHOT Genel Müdürlüğü",
    licenseId: "Izmir-Metropolitan-Municipality-License",
    licenseUrl: "http://acikveri.bizizmir.com/tr/license",
    fetchedAt: generatedAt,
    upstreamLastModified: null,
    sha256: sha256Strings(Object.values(eshotGtfs)),
  };
  const eshotSlice = buildEshotSnapshotSlice({
    gtfs: eshotGtfs,
    gtfsProvenance: eshotProv,
  });

  const baseBundle = buildDatasetBundle(
    {
      datasetVersion,
      generatedAt,
      transformationVersion: options.transformationVersion ?? "1.0.0",
      includeUnverifiedTransfers: options.includeUnverifiedTransfers ?? false,
    },
    [metroSlice, tramSlice, izbanSlice, vapurSlice, eshotSlice],
  );

  const transfersPath =
    options.transfersPath ?? resolve(process.cwd(), "data/transfers/izmir-transfers.json");
  const registry = JSON.parse(readFileSync(transfersPath, "utf8")) as CuratedTransferRegistry;
  const transferResult = applyCuratedTransfers(baseBundle.snapshot, registry);

  const graph = buildTransportGraph(transferResult.snapshot, {
    includeUnverifiedTransfers: options.includeUnverifiedTransfers ?? false,
  });
  const graphValidation = validateTransportGraph(graph);
  const allModes: readonly TransitMode[] = ["bus", "ferry", "metro", "rail", "tram"];
  const activeModes = allModes.filter((mode) => graphValidation.modeCounts[mode].routeEdges > 0);

  return {
    manifest: {
      bundleSchemaVersion: BUNDLE_SCHEMA_VERSION,
      dataSchemaVersion: transferResult.snapshot.schemaVersion,
      datasetVersion: transferResult.snapshot.datasetVersion,
      transformationVersion: options.transformationVersion ?? "1.0.0",
      generatedAt: transferResult.snapshot.generatedAt,
      city: transferResult.snapshot.city,
      activeModes,
      sources: transferResult.snapshot.provenance,
      counts: {
        stops: graphValidation.nodeCount,
        routes: transferResult.snapshot.routes.length,
        patterns: transferResult.snapshot.patterns.length,
        routeEdges: graphValidation.routeEdgeCount,
        transferEdges: graphValidation.transferEdgeCount,
        quarantined: transferResult.snapshot.quarantine.length,
      },
      snapshotSha256: computeSnapshotSha256(transferResult.snapshot),
      snapshotValid: transferResult.validation.valid,
      graphValid: graphValidation.valid,
    },
    snapshot: transferResult.snapshot,
    snapshotValidation: transferResult.validation,
    graphValidation,
  };
}
