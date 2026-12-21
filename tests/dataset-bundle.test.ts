import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildMetroSnapshotSlice, type MetroGtfsFiles } from "../src/adapters/metro/index.js";
import { buildTramvaySnapshotSlice, type TramvayGtfsFiles } from "../src/adapters/tramvay/index.js";
import {
  BUNDLE_SCHEMA_VERSION,
  buildDatasetBundle,
  verifyDatasetBundle,
} from "../src/bundle/index.js";
import type { SourceProvenance } from "../src/transit-schema/index.js";

function loadGtfs(subDir: string): MetroGtfsFiles & TramvayGtfsFiles {
  const dir = resolve(process.cwd(), "tests/fixtures", subDir);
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

const METRO_PROV: SourceProvenance = {
  sourceId: "metro-gtfs-2026-07-09",
  url: "https://www.izmirmetro.com.tr/gtfs/rail-metro-gtfs.zip",
  publisher: "METRO İZMİR",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: "2026-10-26T12:04:33.000Z",
  sha256: "metro-fixture-sha256",
};

const TRAMVAY_PROV: SourceProvenance = {
  sourceId: "tramvay-gtfs-2026-07-16",
  url: "https://www.tramizmir.com/gtfs/rail-tramizmir-gtfs.zip",
  publisher: "İzmir Tramvay",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: "2026-10-26T12:09:01.000Z",
  sha256: "tramvay-fixture-sha256",
};

describe("buildDatasetBundle", () => {
  it("generates a valid versioned İzmir dataset bundle from fixture slices", () => {
    const metroSlice = buildMetroSnapshotSlice({ gtfs: loadGtfs("metro"), gtfsProvenance: METRO_PROV });
    const tramSlice = buildTramvaySnapshotSlice({ gtfs: loadGtfs("tramvay"), gtfsProvenance: TRAMVAY_PROV });

    const bundle = buildDatasetBundle(
      {
        datasetVersion: "2026.12.21-fixture",
        generatedAt: "2026-12-21T09:00:00.000Z",
        transformationVersion: "1.0.0",
      },
      [metroSlice, tramSlice],
    );

    expect(bundle.manifest.bundleSchemaVersion).toBe(BUNDLE_SCHEMA_VERSION);
    expect(bundle.manifest.dataSchemaVersion).toBe("1.0.0");
    expect(bundle.manifest.datasetVersion).toBe("2026.12.21-fixture");
    expect(bundle.manifest.city).toBe("izmir");
    expect(bundle.manifest.activeModes).toEqual(["metro", "tram"]);
    expect(bundle.manifest.sources).toHaveLength(2);
    expect(bundle.manifest.counts.stops).toBeGreaterThan(0);
    expect(bundle.manifest.counts.routeEdges).toBeGreaterThan(0);
    expect(bundle.manifest.snapshotSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(bundle.manifest.snapshotValid).toBe(true);
    expect(bundle.manifest.graphValid).toBe(true);

    const verification = verifyDatasetBundle(bundle);
    expect(verification.valid).toBe(true);
    expect(verification.errors).toEqual([]);
  });

  it("produces identical SHA-256 and manifest regardless of slice order", () => {
    const metroSlice = buildMetroSnapshotSlice({ gtfs: loadGtfs("metro"), gtfsProvenance: METRO_PROV });
    const tramSlice = buildTramvaySnapshotSlice({ gtfs: loadGtfs("tramvay"), gtfsProvenance: TRAMVAY_PROV });
    const options = {
      datasetVersion: "2026.12.21-fixture",
      generatedAt: "2026-12-21T09:00:00.000Z",
    };

    const bundleA = buildDatasetBundle(options, [metroSlice, tramSlice]);
    const bundleB = buildDatasetBundle(options, [tramSlice, metroSlice]);

    expect(bundleA.manifest.snapshotSha256).toBe(bundleB.manifest.snapshotSha256);
    expect(bundleA.manifest).toEqual(bundleB.manifest);
  });

  it("detects snapshot tampering and version mismatch in verifyDatasetBundle", () => {
    const metroSlice = buildMetroSnapshotSlice({ gtfs: loadGtfs("metro"), gtfsProvenance: METRO_PROV });
    const bundle = buildDatasetBundle(
      {
        datasetVersion: "2026.12.21-fixture",
        generatedAt: "2026-12-21T09:00:00.000Z",
      },
      [metroSlice],
    );

    const tampered = {
      ...bundle,
      manifest: {
        ...bundle.manifest,
        datasetVersion: "2026.12.21-tampered",
      },
      snapshot: {
        ...bundle.snapshot,
        stops: bundle.snapshot.stops.slice(0, 1),
      },
    };

    const result = verifyDatasetBundle(tampered);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("datasetVersion"))).toBe(true);
    expect(result.errors.some((e) => e.includes("SHA-256 mismatch"))).toBe(true);
  });
});
