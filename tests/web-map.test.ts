import { describe, expect, it } from "vitest";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { resolvePuzzle } from "../apps/web/src/game/puzzle.js";
import { selectRoute } from "../apps/web/src/game/selectors.js";
import { createWorld } from "../apps/web/src/game/world.js";
import { cameraPadding, HOME_BOUNDS, STOP_CLEARANCE, taskBounds } from "../apps/web/src/map/camera.js";
import {
  hubLinks,
  interchangeStopIds,
  labelSpecs,
  networkFeatures,
  routeFeatures,
  stopFeatures,
  stopRole,
  visitedStopIds,
  type StopContext,
} from "../apps/web/src/map/geojson.js";
import { labelRect, LabelLayer, placeLabels } from "../apps/web/src/map/labels.js";
import { HIT_RADIUS, nearestWithin } from "../apps/web/src/map/hitTest.js";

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
    // With every mode hidden, only a kept walking transfer is drawn.
    const walk = graph.edges.find((e) => e.kind === "transfer")!;
    expect(networkFeatures(graph, new Set(), new Set()).features).toHaveLength(0);
    expect(ids(networkFeatures(graph, new Set(), new Set([walk.id])))).toEqual(new Set([walk.id]));
  });

  it("walking transfers become interchange plates without loops (Konak is one bar)", () => {
    const transfers = graph.edges.filter((e) => e.kind === "transfer");
    const links = hubLinks(graph, transfers);
    // A spanning forest: links = stops - hubs, so no hub draws a closed ring.
    const stops = new Set(transfers.flatMap((e) => [e.from, e.to]));
    const parent = new Map<string, string>();
    const root = (id: string): string => (parent.has(id) ? root(parent.get(id)!) : id);
    for (const e of links) {
      expect(root(e.from)).not.toBe(root(e.to));
      parent.set(root(e.from), root(e.to));
    }
    const hubs = new Set([...stops].map(root)).size;
    expect(links).toHaveLength(stops.size - hubs);
    // Konak: metro, tram, ferry and bus stops joined by three links, not four.
    const konak = [...graph.nodes.values()]
      .filter((n) => /^Konak( İskele)?$/.test(n.stop.name))
      .map((n) => n.id);
    expect(konak).toHaveLength(4);
    expect(new Set(konak.map(root)).size).toBe(1);
    expect(links.filter((e) => konak.includes(e.from) && konak.includes(e.to))).toHaveLength(3);
    // Every plate is drawn once, whichever direction the transfer edges run.
    const drawn = networkFeatures(graph, ALL, new Set()).features.filter((f) => f.properties.mode === "transfer");
    expect(drawn).toHaveLength(links.length);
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
      return {
        remove: () => log.push(`remove ${spec.key}`),
        raise: () => log.push(`raise ${spec.key}`),
        size: () => ({ width: 0, height: 0 }),
        place: () => undefined,
      };
    });
    return { layer, log, created: () => created };
  }
  const spec = (key: string) => ({
    key,
    stopId: key,
    priority: 0,
    lngLat: [0, 0] as [number, number],
    className: "",
    name: key,
  });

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
    expect(cameraPadding({ width: 1440, height: 900 }, 1440, 0)).toEqual({ left: 500, right: 96, top: 88, bottom: 72 });
    const tiny = cameraPadding({ width: 360, height: 200 }, 360, 180);
    expect(tiny.left + tiny.right).toBeLessThanOrEqual(360 * 0.85 + 1);
    expect(tiny.top + tiny.bottom).toBeLessThanOrEqual(200 * 0.85 + 1);
  });
});

describe("mobile map (M14 phase 3)", () => {
  const bounds = { width: 390, height: 350 };
  const item = (key: string, x: number, y: number) => ({ key, x, y, width: 120, height: 24 });

  it("places labels above their stop when there is room", () => {
    expect(placeLabels([item("a", 200, 200)], bounds, [], 13).get("a")).toEqual({ side: "top", dx: 0 });
  });

  it("moves a label off a covering overlay and off an earlier label", () => {
    const filters = { left: 180, top: 0, right: 390, bottom: 60 };
    const sides = placeLabels([item("dest", 260, 90), item("opt", 262, 100)], bounds, [filters], 13);
    const placed = [...sides].map(([key, { side, dx }]) =>
      labelRect(item(key, key === "dest" ? 260 : 262, key === "dest" ? 90 : 100), side, 13, dx),
    );
    const hit = (a: typeof filters, b: typeof filters) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    for (const r of placed) expect(hit(r, filters)).toBe(false);
    expect(hit(placed[0]!, placed[1]!)).toBe(false);
  });

  it("when every side collides, a label covers another label rather than a button", () => {
    // A wide destination label just below an opened legend: beside its stop it leaves the map, above
    // it covers the legend by 4 px, below it covers an option label by 14 px (a larger area).
    const legend = { left: 0, top: 0, right: 390, bottom: 137 };
    const option = { key: "opt", x: 200, y: 230, width: 120, height: 24 };
    const dest = { key: "dest", x: 195, y: 170, width: 380, height: 24 };
    const sides = placeLabels([option, dest], bounds, [legend], 13);
    const d = sides.get("dest")!;
    const r = labelRect(dest, d.side, 13, d.dx);
    expect(r.left < legend.right && r.right > legend.left && r.top < legend.bottom && r.bottom > legend.top).toBe(false);
    expect(d.side).toBe("bottom");
  });

  it("near the edge a label slides inside the map instead of jumping beside its stop", () => {
    const { side, dx } = placeLabels([item("edge", 20, 200)], bounds, [], 13).get("edge")!;
    expect(side).toBe("top");
    const r = labelRect(item("edge", 20, 200), side, 13, dx);
    expect(r.left).toBeGreaterThanOrEqual(0);
    expect(r.right).toBeLessThanOrEqual(bounds.width);
    expect(r.left).toBeLessThanOrEqual(20);
  });

  it("two options at almost the same stop do not cover each other near the edge", () => {
    const a = { key: "1", x: 64, y: 216, width: 216, height: 28 };
    const b = { key: "2", x: 73, y: 226, width: 147, height: 28 };
    const sides = placeLabels([a, b], bounds, [], 13);
    const ra = labelRect(a, sides.get("1")!.side, 13, sides.get("1")!.dx);
    const rb = labelRect(b, sides.get("2")!.side, 13, sides.get("2")!.dx);
    expect(ra.left < rb.right && ra.right > rb.left && ra.top < rb.bottom && ra.bottom > rb.top).toBe(false);
  });

  it("a tap near a choice selects it; a tap far away selects nothing", () => {
    const stops = [{ x: 100, y: 100, id: "a" }, { x: 140, y: 100, id: "b" }];
    expect(nearestWithin({ x: 116, y: 100 }, stops, HIT_RADIUS.coarse)?.id).toBe("a");
    expect(nearestWithin({ x: 125, y: 100 }, stops, HIT_RADIUS.coarse)?.id).toBe("b");
    expect(nearestWithin({ x: 116, y: 100 }, stops, HIT_RADIUS.fine)).toBeUndefined();
    expect(nearestWithin({ x: 100, y: 160 }, stops, HIT_RADIUS.coarse)).toBeUndefined();
  });

  it("two options ending at the same stop: a tap picks the first, like its numbered label", () => {
    const same = [{ x: 100, y: 100, id: "line-72" }, { x: 100, y: 100, id: "line-9022" }];
    expect(nearestWithin({ x: 104, y: 100 }, same, HIT_RADIUS.coarse)?.id).toBe("line-72");
    expect(nearestWithin({ x: 100, y: 124 }, same, HIT_RADIUS.coarse)?.id).toBe("line-72");
  });

  it("camera padding reserves room for the label above the top stop", () => {
    const plain = cameraPadding({ width: 390, height: 360 }, 390, 50);
    const withLabels = cameraPadding({ width: 390, height: 360 }, 390, 50, { halfWidth: 90, height: 24 });
    expect(withLabels.top).toBeGreaterThan(plain.top);
    expect(withLabels.left - plain.left).toBeLessThanOrEqual(48);
  });

  it("camera padding clears a wrapped credit line on phones and leaves desktop alone", () => {
    const labels = { halfWidth: 0, height: 0 };
    const phone = (credits: number) => cameraPadding({ width: 390, height: 360 }, 390, 50, labels, credits).bottom;
    expect(phone(0)).toBe(32);
    expect(phone(46)).toBeGreaterThanOrEqual(46 + STOP_CLEARANCE);
    expect(cameraPadding({ width: 1440, height: 900 }, 1440, 0, labels, 30).bottom).toBe(72);
  });
});
