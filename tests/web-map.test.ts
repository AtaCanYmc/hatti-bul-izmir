import { describe, expect, it } from "vitest";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { resolvePuzzle } from "../apps/web/src/game/puzzle.js";
import { selectRoute } from "../apps/web/src/game/selectors.js";
import { createWorld } from "../apps/web/src/game/world.js";
import { cameraPadding, HOME_BOUNDS, taskBounds } from "../apps/web/src/map/camera.js";
import {
  interchangeStopIds,
  labelSpecs,
  networkFeatures,
  routeFeatures,
  stopFeatures,
  stopRole,
  visitedStopIds,
  type StopContext,
} from "../apps/web/src/map/geojson.js";
import { LabelLayer } from "../apps/web/src/map/labels.js";

const world = createWorld(buildIzmirMultiModalBundle().snapshot);
const { graph } = world;
const challenge = resolvePuzzle(world, { kind: "daily", dateKey: "2026-12-21" })!.challenge;
const route = selectRoute(world, challenge, []);
const nextRides = route.moveOptions.map((o) => o.edges);
const ALL = new Set(["metro", "rail", "tram", "ferry", "bus"] as const);

describe("map GeoJSON builders", () => {
  it("a hidden mode drops its lines, except the player's route and next choices", () => {
    const busEdge = graph.edges.find((e) => e.kind === "route" && e.mode === "bus")!;
    const noBus = new Set(["metro", "rail", "tram", "ferry"] as const);
    const ids = (fc: ReturnType<typeof networkFeatures>) => new Set(fc.features.map((f) => f.properties.id));
    expect(ids(networkFeatures(graph, ALL, new Set())).has(busEdge.id)).toBe(true);
    expect(ids(networkFeatures(graph, noBus, new Set())).has(busEdge.id)).toBe(false);
    expect(ids(networkFeatures(graph, noBus, new Set([busEdge.id]))).has(busEdge.id)).toBe(true);
    // Walking transfers are never filtered.
    const walks = graph.edges.filter((e) => e.kind === "transfer").length;
    expect(networkFeatures(graph, new Set(), new Set()).features).toHaveLength(walks);
  });

  it("route lines keep the player's order and skip unknown ids", () => {
    const ids = nextRides[0]!.map((e) => e.id);
    const fc = routeFeatures(graph, world.edgeById, [...ids, "missing"]);
    expect(fc.features.map((f) => f.properties.id)).toEqual(ids);
  });

  it("stop roles follow the documented precedence", () => {
    const ctx: StopContext = {
      screen: "planning",
      startStopId: "S",
      destinationStopId: "D",
      currentStopId: "S",
      visited: new Set(["V"]),
      nextStopIds: new Set(["N", "D"]),
      interchanges: new Set(["I", "V"]),
      visibleModes: ALL,
    };
    expect(stopRole("D", ctx)).toBe("destination");
    expect(stopRole("S", ctx)).toBe("current");
    expect(stopRole("S", { ...ctx, currentStopId: "X" })).toBe("start");
    expect(stopRole("N", ctx)).toBe("next");
    expect(stopRole("N", { ...ctx, screen: "results" })).toBe("regular");
    expect(stopRole("V", ctx)).toBe("visited");
    expect(stopRole("I", ctx)).toBe("interchange");
    expect(stopRole("D", { ...ctx, screen: "home" })).toBe("regular");
  });

  it("task stops stay on the map whatever the filters hide", () => {
    const fc = stopFeatures(graph, {
      screen: "planning",
      startStopId: challenge.startStopId,
      destinationStopId: challenge.destinationStopId,
      currentStopId: challenge.startStopId,
      visited: visitedStopIds(world.edgeById, []),
      nextStopIds: new Set(nextRides.map((r) => r.at(-1)!.to)),
      interchanges: interchangeStopIds(graph),
      visibleModes: new Set(),
    });
    const ids = new Set(fc.features.map((f) => f.properties.id));
    expect(ids.has(challenge.startStopId)).toBe(true);
    expect(ids.has(challenge.destinationStopId)).toBe(true);
    for (const ride of nextRides) expect(ids.has(ride.at(-1)!.to)).toBe(true);
  });

  it("labels: none at home, numbered next stops while planning", () => {
    const ctx = {
      startStopId: challenge.startStopId,
      destinationStopId: challenge.destinationStopId,
      currentStopId: challenge.startStopId,
      nextRides,
      hoveredStopId: null,
    };
    expect(labelSpecs(graph, { ...ctx, screen: "home" })).toEqual([]);
    const planning = labelSpecs(graph, { ...ctx, screen: "planning" });
    const nums = planning.flatMap((l) => (l.num === undefined ? [] : [l.num]));
    expect(nums).toContain(1);
    expect(new Set(nums).size).toBe(nums.length);
    expect(Math.max(...nums)).toBeLessThanOrEqual(9);
    // Results show no numbered badges.
    expect(labelSpecs(graph, { ...ctx, screen: "results" }).every((l) => l.num === undefined)).toBe(true);
  });
});

describe("map label layer", () => {
  function fakeFactory() {
    const log: string[] = [];
    let created = 0;
    const layer = new LabelLayer((spec) => {
      created++;
      return { remove: () => log.push(`remove ${spec.key}`), raise: () => log.push(`raise ${spec.key}`) };
    });
    return { layer, log, created: () => created };
  }
  const spec = (key: string) => ({ key, lngLat: [0, 0] as [number, number], className: "", name: key });

  it("creates only new labels and removes only stale ones", () => {
    const { layer, log, created } = fakeFactory();
    layer.sync([spec("a"), spec("b")]);
    expect(created()).toBe(2);
    log.length = 0;
    layer.sync([spec("b"), spec("c")]);
    expect(created()).toBe(3);
    expect(log.filter((l) => l.startsWith("remove"))).toEqual(["remove a"]);
    expect(log.filter((l) => l.startsWith("raise"))).toEqual(["raise b", "raise c"]);
    expect(layer.size).toBe(2);
  });

  it("an identical sync rebuilds nothing; clear removes everything", () => {
    const { layer, log, created } = fakeFactory();
    layer.sync([spec("a"), spec("b")]);
    layer.sync([spec("a"), spec("b")]);
    expect(created()).toBe(2);
    expect(log.some((l) => l.startsWith("remove"))).toBe(false);
    layer.clear();
    expect(layer.size).toBe(0);
    expect(log.filter((l) => l.startsWith("remove"))).toHaveLength(2);
  });
});

describe("map camera", () => {
  it("frames start, destination and every next choice", () => {
    const [[minLon, minLat], [maxLon, maxLat]] = taskBounds(
      graph,
      challenge.startStopId,
      challenge.destinationStopId,
      nextRides,
    )!;
    for (const id of [challenge.startStopId, challenge.destinationStopId, ...nextRides.map((r) => r.at(-1)!.to)]) {
      const { lon, lat } = graph.nodes.get(id)!.stop;
      expect(lon).toBeGreaterThanOrEqual(minLon);
      expect(lon).toBeLessThanOrEqual(maxLon);
      expect(lat).toBeGreaterThanOrEqual(minLat);
      expect(lat).toBeLessThanOrEqual(maxLat);
    }
    expect(taskBounds(graph, "missing", challenge.destinationStopId, [])).toBeNull();
    expect(HOME_BOUNDS[0][0]).toBeLessThan(HOME_BOUNDS[1][0]);
  });

  it("padding clears the desktop panel and never eats the canvas", () => {
    expect(cameraPadding({ width: 1440, height: 900 }, 1440, 0)).toEqual({ left: 470, right: 96, top: 88, bottom: 72 });
    const tiny = cameraPadding({ width: 360, height: 200 }, 360, 180);
    expect(tiny.left + tiny.right).toBeLessThanOrEqual(360 * 0.85 + 1);
    expect(tiny.top + tiny.bottom).toBeLessThanOrEqual(200 * 0.85 + 1);
  });
});
