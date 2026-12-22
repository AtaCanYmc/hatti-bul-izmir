import { describe, expect, it } from "vitest";
import {
  buildDailyPuzzle,
  buildIntroPuzzle,
  buildIzmirCampaign,
  PINNED_CAMPAIGN,
  PINNED_DAILIES,
  PINNED_INTRO,
} from "../src/campaign/index.js";
import { solveChallenge } from "../src/challenges/index.js";
import { buildTransportGraph, type RouteEdge } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { resolvePuzzle } from "../apps/web/src/game/puzzle.js";
import { createWorld } from "../apps/web/src/game/world.js";

const bundle = buildIzmirMultiModalBundle();
const graph = buildTransportGraph(bundle.snapshot);
const izban = graph.edges.filter((e): e is RouteEdge => e.kind !== "transfer" && e.routeId === "izban:B1");
const nameOf = (id: string) => graph.nodes.get(id)?.stop.name;

/** Seconds along the İZBAN main line from one station to another in pattern order. */
function rideSeconds(patternId: string, from: string, to: string): number {
  const stops = bundle.snapshot.patterns.find((p) => p.id === patternId)!.stops;
  const names = stops.map((s) => nameOf(s.stopId));
  const a = names.indexOf(from);
  const b = names.indexOf(to);
  expect(a).toBeGreaterThanOrEqual(0);
  expect(b).toBeGreaterThan(a);
  return stops.slice(a + 1, b + 1).reduce((t, s) => t + (s.travelTimeFromPrevSec ?? 0), 0);
}

describe("M14 phase 5: İZBAN data credibility (F06, D-019)", () => {
  it("prices every İZBAN ride in seconds, never with the 1-point game cost", () => {
    expect(izban.length).toBeGreaterThan(0);
    expect(izban.filter((e) => e.cost.unit !== "seconds")).toEqual([]);
    expect(izban.every((e) => e.cost.value >= 30)).toBe(true);
  });

  it("puts Halkapınar–Aliağa near the timetable (about an hour), not ~7 minutes", () => {
    const north = rideSeconds("izban:B1:dir0", "Halkapınar", "Aliağa") / 60;
    const south = rideSeconds("izban:B1:dir1", "Aliağa", "Halkapınar") / 60;
    for (const minutes of [north, south]) {
      expect(minutes).toBeGreaterThan(45);
      expect(minutes).toBeLessThan(80);
    }
  });

  it("models Alsancak as a branch off Halkapınar: Hilal–Halkapınar is direct", () => {
    const links = (a: string, b: string) => izban.some((e) => nameOf(e.from) === a && nameOf(e.to) === b);
    expect(links("Hilal", "Halkapınar")).toBe(true);
    expect(links("Halkapınar", "Hilal")).toBe(true);
    expect(links("Hilal", "Alsancak")).toBe(false);
    expect(links("Alsancak", "Hilal")).toBe(false);
    const alsancakLinks = izban.filter((e) => nameOf(e.from) === "Alsancak" || nameOf(e.to) === "Alsancak");
    expect(new Set(alsancakLinks.flatMap((e) => [nameOf(e.from), nameOf(e.to)]))).toEqual(new Set(["Alsancak", "Halkapınar"]));
  });

  it("bumps the dataset version", () => {
    expect(graph.datasetVersion).toBe("2026.12.22-izmir-m14");
  });
});

describe("M14 phase 5: pinned puzzles survive the data change (D-019)", () => {
  const levels = buildIzmirCampaign(graph).chapters.flatMap((c) => c.levels);

  it("keeps every campaign level's stops, rules and difficulty label as pinned", () => {
    expect(levels.map((l) => l.id)).toEqual(Object.keys(PINNED_CAMPAIGN));
    for (const level of levels) {
      const pin = PINNED_CAMPAIGN[level.id]!;
      expect(level.challenge.startStopId).toBe(pin.startStopId);
      expect(level.challenge.destinationStopId).toBe(pin.destinationStopId);
      expect(level.challenge.constraints).toEqual(pin.constraints);
      expect(level.templateId).toBe(pin.templateId);
      expect(level.difficulty).toBe(pin.difficulty);
      expect(level.simulatedDisruption).toBe(pin.simulatedDisruption);
    }
  });

  it("scores pinned levels on the current data", () => {
    for (const level of levels) {
      const reference = solveChallenge(graph, level.challenge).reference;
      expect(reference).not.toBeNull();
      expect(level.challenge.baseline.totalCost).toBe(reference!.totalCost);
      expect(level.challenge.datasetVersion).toBe(graph.datasetVersion);
    }
  });

  it("keeps the launch dailies and generates later dates from current data", () => {
    for (const [dateKey, pin] of Object.entries(PINNED_DAILIES)) {
      const daily = buildDailyPuzzle(graph, dateKey)!;
      expect([daily.challenge.startStopId, daily.challenge.destinationStopId]).toEqual([pin.startStopId, pin.destinationStopId]);
      expect(daily.challenge.seed).toBe(`daily-${dateKey}`);
    }
    expect(PINNED_DAILIES["2026-12-23"]).toBeUndefined();
    const next = buildDailyPuzzle(graph, "2026-12-23");
    expect(next).not.toBeNull();
    expect(next!.challenge.seed).toBe("daily-2026-12-23");
  });

  it("keeps the intro tour as pinned", () => {
    const intro = buildIntroPuzzle(graph)!;
    expect(intro.challenge.startStopId).toBe(PINNED_INTRO.startStopId);
    expect(intro.challenge.destinationStopId).toBe(PINNED_INTRO.destinationStopId);
    expect([nameOf(intro.challenge.startStopId), nameOf(intro.challenge.destinationStopId)]).toEqual(["Fahrettin Altay", "Karataş"]);
  });
});

describe("M14 phase 5: generated tasks fit their mode and do not repeat", () => {
  const world = createWorld(bundle.snapshot);
  const task = (mode: "free_journey" | "scenario", seedIndex: number, difficulty?: "easy" | "medium" | "hard") =>
    resolvePuzzle(world, { kind: "generated", mode, seedIndex, difficulty })!;
  const trip = (p: ReturnType<typeof task>) => `${p.challenge.startStopId}|${p.challenge.destinationStopId}`;

  it("always closes a stop in Disruption tasks", () => {
    for (let i = 0; i < 20; i++) {
      const p = task("scenario", i);
      expect(p.simulatedDisruption).toBe(true);
      expect(p.challenge.constraints.forbiddenStopIds?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it.each([
    ["free_journey", undefined],
    ["free_journey", "hard"],
    ["scenario", undefined],
  ] as const)("never repeats a trip within eight tasks in a row (%s, %s)", (mode, difficulty) => {
    const trips = Array.from({ length: 24 }, (_, i) => trip(task(mode, i, difficulty)));
    for (let i = 0; i + 8 <= trips.length; i++) expect(new Set(trips.slice(i, i + 8)).size).toBe(8);
  });

  it("is the same puzzle every time for the same task", () => {
    const other = createWorld(bundle.snapshot);
    for (const i of [0, 5, 13]) {
      expect(resolvePuzzle(other, { kind: "generated", mode: "free_journey", seedIndex: i, difficulty: undefined })).toEqual(
        task("free_journey", i),
      );
    }
  });
});
