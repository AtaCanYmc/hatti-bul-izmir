import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { buildMetroSnapshotSlice, type MetroGtfsFiles } from "../src/adapters/metro/index.js";
import { buildTramvaySnapshotSlice, type TramvayGtfsFiles } from "../src/adapters/tramvay/index.js";
import { combineSnapshotSlices, type SnapshotSlice } from "../src/snapshot/index.js";
import type { SourceProvenance, TransitSnapshot } from "../src/transit-schema/index.js";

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

function buildDirectedAdjacency(snapshot: TransitSnapshot): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  for (const pat of snapshot.patterns) {
    for (let i = 0; i < pat.stops.length - 1; i++) {
      const from = pat.stops[i]!.stopId;
      const to = pat.stops[i + 1]!.stopId;
      let neighbors = adj.get(from);
      if (!neighbors) {
        neighbors = new Set<string>();
        adj.set(from, neighbors);
      }
      neighbors.add(to);
    }
  }
  return adj;
}

function canReach(adj: Map<string, Set<string>>, start: string, target: string): boolean {
  if (start === target) return true;
  const visited = new Set<string>([start]);
  const queue: string[] = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = adj.get(cur);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (next === target) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

describe("Metro + Tramvay snapshot integration", () => {
  const metroSlice = buildMetroSnapshotSlice({ gtfs: loadGtfs("metro"), gtfsProvenance: METRO_PROV });
  const tramvaySlice = buildTramvaySnapshotSlice({ gtfs: loadGtfs("tramvay"), gtfsProvenance: TRAMVAY_PROV });
  const opts = { datasetVersion: "izmir-rail-tram-2026-12-20.1", generatedAt: "2026-12-20T00:00:00.000Z" };

  it("combines Metro and Tramvay slices cleanly with zero collisions, zero invented transfers, and passes validation", () => {
    const { snapshot, validation, collisions } = combineSnapshotSlices(opts, [metroSlice, tramvaySlice]);

    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(collisions).toEqual([]);
    expect(snapshot.quarantine).toEqual([]);
    expect(snapshot.transfers).toEqual([]);

    expect(snapshot.stops).toHaveLength(77); // 24 Metro + 53 Tramvay
    expect(snapshot.routes).toHaveLength(7); // 2 Metro + 5 Tramvay
    expect(snapshot.calendars).toHaveLength(6); // 3 Metro + 3 Tramvay
    expect(snapshot.patterns).toHaveLength(12); // 4 Metro + 8 Tramvay
    expect(snapshot.trips).toHaveLength(24); // 8 Metro + 16 Tramvay
    expect(snapshot.dataQuality).toHaveLength(2);

    // Same-name stations across modes are NOT merged
    expect(snapshot.stops.find((s) => s.id === "metro:6")?.name).toBe("Halkapınar");
    expect(snapshot.stops.find((s) => s.id === "tram:1")?.name).toBe("Halkapınar");
    expect(snapshot.stops.find((s) => s.id === "metro:17")?.name).toBe("Fahrettin Altay");
    expect(snapshot.stops.find((s) => s.id === "tram:21")?.name).toBe("Fahrettin Altay");
  });

  it("is deterministic regardless of call repetition or slice input order", () => {
    const runA = combineSnapshotSlices(opts, [metroSlice, tramvaySlice]);
    const runB = combineSnapshotSlices(opts, [metroSlice, tramvaySlice]);
    const runReversed = combineSnapshotSlices(opts, [tramvaySlice, metroSlice]);

    expect(JSON.stringify(runA.snapshot)).toBe(JSON.stringify(runB.snapshot));
    expect(JSON.stringify(runA.snapshot)).toBe(JSON.stringify(runReversed.snapshot));
  });

  it("detects duplicate IDs and quarantines collisions without silent merging", () => {
    const duplicateSlice: SnapshotSlice = {
      ...metroSlice,
      report: { ...metroSlice.report, adapter: "metro-duplicate-test" },
    };
    const { snapshot, collisions } = combineSnapshotSlices(opts, [metroSlice, duplicateSlice]);

    expect(collisions.length).toBeGreaterThan(0);
    expect(collisions.some((c) => c.entityType === "stop" && c.id === "metro:12")).toBe(true);
    expect(collisions.some((c) => c.entityType === "route" && c.id === "metro:1")).toBe(true);
    expect(snapshot.quarantine.some((q) => q.code === "DUPLICATE_STOP_COLLISION")).toBe(true);
    expect(snapshot.stops).toHaveLength(24); // First slice preserved untouched
  });

  it("proves directed reachability within Metro and Tramvay and strict isolation across modes (no transfers)", () => {
    const { snapshot } = combineSnapshotSlices(opts, [metroSlice, tramvaySlice]);
    const adj = buildDirectedAdjacency(snapshot);

    // Metro bidirectional via separate directed patterns
    expect(canReach(adj, "metro:12", "metro:24")).toBe(true); // Evka - 3 -> Kaymakamlık
    expect(canReach(adj, "metro:24", "metro:12")).toBe(true); // Kaymakamlık -> Evka - 3

    // Tramvay Konak bidirectional endpoints
    expect(canReach(adj, "tram:1", "tram:21")).toBe(true); // Halkapınar -> Fahrettin Altay
    expect(canReach(adj, "tram:21", "tram:1")).toBe(true); // Fahrettin Altay -> Halkapınar

    // Tramvay Karşıyaka + Çiğli + Turuncu connected via shared Tramvay stops (Flamingo=40, Mavişehir=36)
    expect(canReach(adj, "tram:24", "tram:40")).toBe(true); // Alaybey -> Flamingo
    expect(canReach(adj, "tram:24", "tram:38")).toBe(true); // Alaybey -> Ataşehir (via Mavişehir)

    // Strict mode isolation: zero invented transfers between Metro and Tramvay
    expect(canReach(adj, "metro:6", "tram:1")).toBe(false); // Halkapınar Metro -/-> Halkapınar Tram
    expect(canReach(adj, "tram:1", "metro:6")).toBe(false);
    expect(canReach(adj, "metro:17", "tram:21")).toBe(false); // F. Altay Metro -/-> F. Altay Tram
  });
});
