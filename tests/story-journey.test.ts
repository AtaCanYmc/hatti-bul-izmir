import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MIN_CHOICE_POINTS } from "../src/challenges/index.js";
import { generateCharacter } from "../src/characters/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { findShortestPath, listMoveOptions, validatePlayerRoute } from "../src/routing/index.js";
import {
  buildJourney,
  journeyKeys,
  KEYS_PER_JOURNEY,
  nextJourney,
  objectiveConstraints,
  planStory,
  STORY_CATALOG,
  storyOutcome,
  validateStory,
  type StoryJourney,
} from "../src/stories/index.js";
import { benchmarkJourneys } from "../src/stories/journeyBenchmark.js";
import { viableOptions } from "../src/stories/journey.js";
import { stopPhrase } from "../src/stories/turkish.js";

const snapshot = buildIzmirMultiModalBundle().snapshot;
const graph = buildTransportGraph(snapshot);
const sha = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const outcomes = Array.from({ length: 300 }, (_, i) => buildJourney(graph, `journey-${i}`));
const journeys = outcomes.map((o) => o.journey).filter((j): j is StoryJourney => j !== null);
const task = (j: StoryJourney) => ({ ...j.puzzle.challenge.constraints, startStopId: j.trip.start.id, targetStopId: j.trip.destination.id });
const best = (j: StoryJourney) => j.puzzle.paretoFront[0]!;

describe("story journeys", () => {
  it("solves nearly every premise, in every rule family", () => {
    expect(journeys.length).toBeGreaterThanOrEqual(297);
    expect(new Set(journeys.map((j) => j.plan.family)).size).toBe(STORY_CATALOG.objectiveFamilies.length);
  });

  it("can be played move by move to a valid finish that the story calls an arrival", () => {
    for (const j of journeys) {
      const route = best(j);
      const c = j.puzzle.challenge.constraints;
      const rules = {
        haltStopIds: new Set([j.trip.destination.id, ...(c.requiredStopIds ?? [])]),
        closedStopIds: new Set(c.forbiddenStopIds ?? []),
      };
      const played: string[] = [];
      const visited = new Set([j.trip.start.id]);
      let at = j.trip.start.id;
      while (at !== j.trip.destination.id || played.length < route.edges.length) {
        const options = listMoveOptions(graph, at, { ...rules, visitedStopIds: visited }).filter((o) => !o.closed);
        const move = options.find((o) => o.edges.every((e, k) => e.to === route.edges[played.length + k]?.to));
        expect(move, `${j.plan.seed} at ${at}`).toBeDefined();
        for (const e of move!.edges) {
          played.push(e.id);
          visited.add(e.to);
          at = e.to;
        }
      }
      const result = validatePlayerRoute(graph, played, task(j));
      expect(result.errors, j.plan.seed).toEqual([]);
      expect(storyOutcome(j.plan, result)).toBe("arrived");
    }
  });

  it("plays by the rule it tells, and only that rule", () => {
    for (const j of journeys) {
      expect(j.trip.objective.family).toBe(j.plan.family);
      expect(j.puzzle.challenge.constraints).toEqual(objectiveConstraints(j.trip.objective));
      expect(j.puzzle.fallbackUsed).toBe(false);
      expect(validateStory(j.plan, j.character.persona, j.trip)).toEqual([]);
      expect(j.plan).toEqual(planStory(j.plan.seed, generateCharacter(j.plan.seed).persona));
    }
  });

  it("has a rule that changes the answer: the fastest route breaks every hard one", () => {
    for (const j of journeys) {
      if (STORY_CATALOG.objectiveFamilies.find((f) => f.id === j.plan.family)!.kind === "soft") continue;
      const free = findShortestPath(graph, j.trip.start.id, j.trip.destination.id);
      const result = validatePlayerRoute(graph, free.edges.map((e) => e.id), task(j));
      expect(storyOutcome(j.plan, result), j.plan.seed).toBe("rule-broken");
    }
  });

  it("leaves real choices", () => {
    for (const j of journeys) {
      expect(j.puzzle.quality.choicePoints).toBeGreaterThanOrEqual(MIN_CHOICE_POINTS);
      expect(viableOptions(graph, j.puzzle).some((m) => m.viable >= 2), j.plan.seed).toBe(true);
    }
  });

  it("never names a stop in a rule that another stop could be mistaken for", () => {
    for (const { trip } of journeys) {
      if (!("stop" in trip.objective)) continue;
      const named = stopPhrase(trip.objective.stop);
      expect(snapshot.stops.filter((s) => stopPhrase(s) === named)).toHaveLength(1);
    }
  });

  it("is reproducible, versioned and pinned for journey generator 1.1.0", () => {
    const j = journeys[0]!;
    expect(buildJourney(graph, j.plan.seed).journey).toEqual(j);
    expect(j.identity).toMatchObject({
      seed: j.plan.seed,
      storyGeneratorVersion: "1.0.0",
      storyCatalogVersion: "1.1.0",
      journeyGeneratorVersion: "1.1.0",
      datasetVersion: snapshot.datasetVersion,
      challengeGeneratorVersion: "3.0.0",
      rulesetVersion: "1.0.0",
      scoringVersion: "2.0.0",
    });
    expect(Object.values(j.identity).every((v) => typeof v === "string" && v.length > 0)).toBe(true);
    // A changed trip would change a saved journey: bump JOURNEY_GENERATOR_VERSION, then re-pin.
    expect(sha(journeys.map((x) => [x.plan.seed, x.trip]))).toBe("3c3dfa9a5e9b3adf");
  });

  it("fails visibly, within its bound, when the network has no such trip", () => {
    const none = buildJourney({ ...graph, outgoing: new Map() }, "journey-0");
    expect(none.journey).toBeNull();
    // Metro alone has one line: no transfers to limit or trade, and no way round a closed stop.
    const metro = buildTransportGraph({
      ...snapshot,
      stops: snapshot.stops.filter((s) => s.mode === "metro"),
      routes: snapshot.routes.filter((r) => r.mode === "metro"),
      patterns: snapshot.patterns.filter((p) => snapshot.routes.some((r) => r.id === p.routeId && r.mode === "metro")),
      transfers: [],
    });
    for (let i = 0; i < 20; i++) {
      const out = buildJourney(metro, `metro-${i}`);
      expect(out.journey).toBeNull();
      expect(Object.keys(out.rejections).length).toBeGreaterThan(0);
    }
    expect(nextJourney(metro, "metro", [])).toBeNull();
  });

  it("does not repeat a recent name, premise, reason or trip, and gives up gracefully when it must", () => {
    let recent: string[] = [];
    for (let i = 0; i < 150; i++) {
      const j = nextJourney(graph, `fresh-${i}`, recent)!;
      const keys = journeyKeys(j);
      expect(keys).toHaveLength(KEYS_PER_JOURNEY);
      expect(keys.some((k) => recent.includes(k))).toBe(false);
      expect(buildJourney(graph, j.plan.seed).journey).toEqual(j);
      recent = [...keys, ...recent].slice(0, 6 * KEYS_PER_JOURNEY);
    }
    const every = STORY_CATALOG.situations.flatMap((s) => STORY_CATALOG.objectiveFamilies.map((f) => `${s.id}|${f.id}`));
    expect(nextJourney(graph, "journey-0", every)).toEqual(buildJourney(graph, "journey-0").journey);
  });

  it("reports the same benchmark for the same seeds", () => {
    const { report } = benchmarkJourneys(graph, 20, "bench");
    expect(benchmarkJourneys(graph, 20, "bench").report).toEqual(report);
    for (const f of Object.values(report.families)) {
      expect(f.validRoutes).toBe(f.solved);
      expect(f.objectiveMatches).toBe(f.solved);
      expect(f.fallbacks).toBe(0);
      expect(f.viableChoicePoints.min).toBeGreaterThanOrEqual(1);
    }
  });
});
