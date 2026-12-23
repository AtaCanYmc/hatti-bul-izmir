import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseProgressState } from "../src/campaign/index.js";
import { findConstrainedSolutions } from "../src/challenges/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { journeyKeys, storyOutcome, writeOutcome, type ObjectiveFamilyId } from "../src/stories/index.js";
import { applyCompletion, evaluateAttempt } from "../apps/web/src/game/outcome.js";
import { resolvePuzzle, taskKey } from "../apps/web/src/game/puzzle.js";
import { createInitialState, EMPTY_ATTEMPT, gameReducer } from "../apps/web/src/game/reducer.js";
import { selectRoute } from "../apps/web/src/game/selectors.js";
import { restorePlanning, restoreSession, toPlaySession } from "../apps/web/src/game/session.js";
import {
  arrivalStamp,
  drawStory,
  isStoryModeOn,
  passRides,
  readStoryLink,
  rememberJourney,
  resolveStory,
  storyIdentity,
  storyProgress,
  storyTaskFor,
} from "../apps/web/src/game/story.js";
import type { GameState, Outcome } from "../apps/web/src/game/types.js";
import { pendingVisitStopId } from "../apps/web/src/game/visit.js";
import { createWorld } from "../apps/web/src/game/world.js";
import { stopFeatures } from "../apps/web/src/map/geojson.js";

const world = createWorld(buildIzmirMultiModalBundle().snapshot);
const TODAY = "2026-12-23";
const stories = Array.from({ length: 40 }, (_, i) => drawStory(world, `web-${i}`, [])!);

function ofFamily(family: ObjectiveFamilyId) {
  const found = stories.find((s) => s.journey.plan.family === family);
  if (!found) throw new Error(`no ${family} story in the sample`);
  return found;
}

/** The fastest route that ignores the story's rule: it always breaks a hard one (D-029). */
function fastest(journey: (typeof stories)[number]["journey"]) {
  const { start, destination } = journey.trip;
  return findConstrainedSolutions(world.graph, { startStopId: start.id, targetStopId: destination.id }).solutions[0]!.edges;
}

describe("story tasks in the web game", () => {
  it("stays hidden until it is approved, with a preview address", () => {
    expect(isStoryModeOn("")).toBe(false);
    expect(isStoryModeOn("?utm=hikaye")).toBe(false);
    expect(isStoryModeOn("?hikaye")).toBe(true);
    expect(isStoryModeOn("?a=1&hikaye=1")).toBe(true);
  });

  it("reads a playtest address, and only within the preview", () => {
    expect(readStoryLink("?hikaye&yolculuk=story-07-2&sade")).toEqual({ seed: "story-07-2", plain: true });
    expect(readStoryLink("?hikaye&yolculuk=story-07-2")).toEqual({ seed: "story-07-2", plain: false });
    expect(readStoryLink("?hikaye")).toEqual({ seed: null, plain: false });
    expect(readStoryLink("?yolculuk=story-07-2&sade")).toEqual({ seed: null, plain: false });
    for (const bad of ["", "a b", "<img>", "x".repeat(65)]) {
      expect(readStoryLink(`?hikaye&yolculuk=${encodeURIComponent(bad)}`).seed).toBeNull();
    }
    const { task } = stories[0]!;
    expect(storyTaskFor(world, task.seed)).toEqual(task);
  });

  it("builds a journey once: every lookup is the same object, puzzle included", () => {
    const { task, journey } = stories[0]!;
    expect(resolveStory(world, task.seed)).toBe(journey);
    expect(resolvePuzzle(world, { ...task })).toBe(journey.puzzle);
    expect(taskKey(task)).not.toBe(taskKey(stories[1]!.task));
    // Another app instance rebuilds the same story from the seed.
    const other = createWorld(buildIzmirMultiModalBundle().snapshot);
    expect(resolveStory(other, task.seed)).toEqual(journey);
  });

  it("remembers a bounded number of recent journeys and avoids them", () => {
    let recent: string[] = [];
    for (const { journey } of stories) recent = rememberJourney(recent, journey);
    expect(recent).toHaveLength(24);
    const last = stories.at(-1)!;
    const next = drawStory(world, last.task.seed, recent)!;
    expect(next.task.seed).not.toBe(last.task.seed);
    expect(journeyKeys(next.journey).some((k) => recent.includes(k))).toBe(false);
  });

  it("retry keeps the story and starts a clean attempt; it does nothing elsewhere", () => {
    const { task } = stories[0]!;
    const outcome = { score: { valid: true }, mastery: 3 } as unknown as Outcome;
    let s: GameState = createInitialState(TODAY);
    expect(gameReducer(s, { type: "retry" })).toBe(s);
    s = gameReducer(gameReducer(s, { type: "startTask", task }), { type: "begin" });
    expect(gameReducer(s, { type: "retry" })).toBe(s);
    s = gameReducer(s, { type: "move", edgeIds: ["e1"], announcement: "" });
    s = gameReducer(s, { type: "undo" });
    expect(s.screen.name === "planning" && s.screen.task).toBe(task);
    s = gameReducer(s, { type: "complete", outcome, announcement: "" });
    expect(gameReducer(s, { type: "nextTask" })).toBe(s);
    s = gameReducer(s, { type: "retry" });
    expect(s.screen).toEqual({ name: "planning", task, attempt: EMPTY_ATTEMPT });
    s = gameReducer(s, { type: "complete", outcome, announcement: "" });
    expect(s.completions).toBe(2);
  });

  it("restores a story mid-route, and drops one this build would tell differently", () => {
    const { task, journey } = stories[0]!;
    const first = journey.puzzle.paretoFront[0]!.edges[0]!;
    const screen = { name: "planning" as const, task, attempt: { ...EMPTY_ATTEMPT, moves: [[first.id]], undoCount: 1 } };
    const saved = JSON.parse(JSON.stringify(toPlaySession(screen)));
    expect(restorePlanning(world, saved, TODAY)).toEqual(screen);
    const old = { ...saved, task: { ...task, identity: task.identity.replace("storyCatalogVersion=", "storyCatalogVersion=0.") } };
    expect(restorePlanning(world, old, TODAY)).toBeNull();
    for (const seed of [undefined, "", "a b", "x".repeat(65)]) {
      expect(restorePlanning(world, { ...saved, task: { ...task, seed } }, TODAY)).toBeNull();
    }
  });
});

describe("the story's rule during and after the trip", () => {
  it("a stop to visit is open, then done; reaching the end without it is missed", () => {
    const { journey } = ofFamily("visit-stop");
    const via = pendingVisitStopId(journey.puzzle.challenge, [journey.trip.start.id])!;
    const at = (routeStopIds: string[], atDestination = false) => storyProgress(journey, { routeStopIds, atDestination, transfers: 0 });
    expect(at([])).toMatchObject({ tone: "open", text: expect.stringMatching(/^önce .+ uğra$/) });
    expect(at([via])).toMatchObject({ tone: "done", text: expect.stringMatching(/ uğradın$/) });
    expect(at(["x"], true)).toMatchObject({ tone: "missed", text: expect.stringMatching(/ uğramadın$/) });
    expect(pendingVisitStopId(journey.puzzle.challenge, [via])).toBeNull();
  });

  it("the map rings the stop to visit even when its mode is filtered out", () => {
    const { journey } = ofFamily("visit-stop");
    const visitStopId = pendingVisitStopId(journey.puzzle.challenge, [])!;
    const features = stopFeatures(world.graph, {
      screen: "planning",
      startStopId: journey.trip.start.id,
      destinationStopId: journey.trip.destination.id,
      visitStopId,
      currentStopId: journey.trip.start.id,
      visited: new Set(),
      nextStopIds: new Set(),
      interchanges: new Set(),
      visibleModes: new Set(),
    }).features;
    expect(features.find((f) => f.properties.id === visitStopId)?.properties.role).toBe("visit");
  });

  it("transfers left count down to the limit and past it", () => {
    const { journey } = ofFamily("transfer-limit");
    const o = journey.trip.objective;
    if (o.family !== "transfer-limit") throw new Error("family");
    const used = (transfers: number) => storyProgress(journey, { routeStopIds: [], atDestination: false, transfers });
    expect(used(0).text).toBe(`${o.maxTransfers} aktarma hakkın var`);
    expect(used(o.maxTransfers).text).toBe("aktarma hakkın kalmadı");
    expect(used(o.maxTransfers + 1).tone).toBe("missed");
  });

  it.each(["visit-stop", "transfer-limit"] as const)("%s: the best route arrives, the fastest one breaks the rule", (family) => {
    const { journey } = ofFamily(family);
    const { challenge, paretoFront } = journey.puzzle;
    const play = (edges: readonly { id: string }[]) =>
      evaluateAttempt(world, challenge, paretoFront, { ...EMPTY_ATTEMPT, moves: edges.map((e) => [e.id]) }).score;
    const good = play(paretoFront[0]!.edges);
    expect(storyOutcome(journey.plan, good.validation)).toBe("arrived");
    const bad = play(fastest(journey));
    expect(bad.valid).toBe(false);
    expect(storyOutcome(journey.plan, bad.validation)).toBe("rule-broken");
    expect(writeOutcome(journey.plan, journey.character.persona, journey.trip, bad.validation)).not.toBe(
      writeOutcome(journey.plan, journey.character.persona, journey.trip, good.validation),
    );
  });

  it("the pass splits the lines at the visited stop and repeats none in a row", () => {
    const { journey } = ofFamily("visit-stop");
    const { edges } = journey.puzzle.paretoFront[0]!;
    const via = pendingVisitStopId(journey.puzzle.challenge, [])!;
    const { toVisit, toEnd } = passRides(edges, via);
    expect(toVisit.length).toBeGreaterThan(0);
    for (const part of [toVisit, toEnd]) part.forEach((r, i) => expect(r.routeId).not.toBe(part[i - 1]?.routeId));
    expect(passRides(edges, null).toVisit).toEqual([]);
    expect(passRides([], null)).toEqual({ toVisit: [], toEnd: [] });
  });

  it("stamps BULUŞTU only on stories about meeting someone", () => {
    expect(new Set(stories.map((s) => arrivalStamp(s.journey)))).toEqual(new Set(["BULUŞTU", "VARDI"]));
    expect(arrivalStamp(stories.find((s) => s.journey.plan.situationId.includes("friend") || s.journey.plan.situationId.includes("family"))!.journey)).toBe("BULUŞTU");
  });

  it("selects moves on the story's own trip", () => {
    const { journey } = stories[0]!;
    const route = selectRoute(world, journey.puzzle.challenge, []);
    expect(route.currentStopId).toBe(journey.trip.start.id);
    expect(route.moveOptions.length).toBeGreaterThan(0);
  });
});

describe("story progress and saved stories (STORY-06, D-031)", () => {
  const play = ({ journey }: (typeof stories)[number], edges = journey.puzzle.paretoFront[0]!.edges) =>
    evaluateAttempt(world, journey.puzzle.challenge, journey.puzzle.paretoFront, { ...EMPTY_ATTEMPT, moves: edges.map((e) => [e.id]) });
  // A v2 save from before campaign revisions, as an earlier release wrote it.
  const oldSave = JSON.stringify({
    schemaVersion: 2,
    campaignLevels: { "karsiyaka-1": { completed: true, bestScore: 145, bestMastery: 3, attempts: 2 } },
    dailyHistory: {
      "2026-12-20": { completed: true, bestScore: 150, bestMastery: 3, attempts: 1 },
      "2026-12-21": { completed: true, bestScore: 140, bestMastery: 2, attempts: 1 },
    },
    visitedStopIds: ["metro:1"],
    modeUsageCounts: { metro: 4 },
    totalCompletedMissions: 3,
  });

  it("a valid story adds journal stats and leaves campaign and daily records alone", () => {
    const before = parseProgressState(oldSave).state;
    const story = ofFamily("transfer-limit");
    const after = applyCompletion(before, story.task, play(story), story.journey.puzzle.simulatedDisruption);
    expect(after.totalCompletedMissions).toBe(4);
    expect(after.visitedStopIds.length).toBeGreaterThan(1);
    expect(after.campaignLevels).toEqual(before.campaignLevels);
    expect(after.dailyHistory).toEqual(before.dailyHistory);
    expect(after.dailyStreak).toEqual(before.dailyStreak);
    expect(after.completedDisruptions).toBe(0);
    // Same schema: the save reads back unchanged.
    expect(parseProgressState(JSON.stringify(after)).state).toEqual(after);
  });

  it("a closed-stop story counts as a disruption; a broken rule counts for nothing", () => {
    const empty = parseProgressState(null).state;
    const closed = ofFamily("closed-stop");
    const done = applyCompletion(empty, closed.task, play(closed), closed.journey.puzzle.simulatedDisruption);
    expect(done.unlockedAchievements).toContain("disruption_solver");
    const visit = ofFamily("visit-stop");
    expect(applyCompletion(empty, visit.task, play(visit, fastest(visit.journey)), false)).toBe(empty);
  });

  it("notices changed content even when no version was bumped", () => {
    const { journey, task } = stories[0]!;
    expect(storyIdentity(journey)).toBe(task.identity);
    for (const changed of [
      { ...journey, copy: { ...journey.copy, brief: `${journey.copy.brief} ` } },
      { ...journey, character: { ...journey.character, appearance: { ...journey.character.appearance, hairStyle: "other" } } },
      { ...journey, trip: { ...journey.trip, start: journey.trip.destination } },
    ]) {
      expect(storyIdentity(changed as typeof journey)).not.toBe(task.identity);
    }
  });

  it("says a saved story was lost, and only a story", () => {
    const { task } = stories[0]!;
    const saved = { task, moves: [], hintsUsed: 0, undoCount: 0 };
    expect(restoreSession(world, saved, TODAY)).toMatchObject({ screen: { name: "planning" }, storyLost: false });
    expect(restoreSession(world, { ...saved, task: { ...task, identity: "old" } }, TODAY)).toEqual({ screen: null, storyLost: true });
    expect(restoreSession(world, { ...saved, moves: [["no-such-edge"]] }, TODAY)).toEqual({ screen: null, storyLost: true });
    // The STORY-05 preview saved `versions` instead of `identity`.
    expect(restoreSession(world, { ...saved, task: { kind: "story", seed: task.seed, versions: "x" } }, TODAY).storyLost).toBe(true);
    for (const raw of [null, 7, "x", {}, { task: null }, { ...saved, task: { kind: "daily", dateKey: "2020-01-01" } }]) {
      expect(restoreSession(world, raw, TODAY)).toEqual({ screen: null, storyLost: false });
    }
    // The note goes away with the next task.
    const lost = createInitialState(TODAY, null, true);
    expect(gameReducer(lost, { type: "startTask", task }).storyLost).toBe(false);
  });

  /**
   * One story mid-route, as saved by the build that recorded it. If this fails, the build now tells a
   * different story for the same seed: bump the version of the part that changed, then record again
   * with RECORD_STORY_REPLAY=1.
   */
  it("replays a recorded story: same person, looks, wording, rule and moves", () => {
    const path = new URL("./fixtures/stories/replay.json", import.meta.url);
    const describeStory = (s: (typeof stories)[number], moves: readonly (readonly string[])[]) => ({
      session: { task: s.task, moves, hintsUsed: 1, undoCount: 1 },
      character: s.journey.character,
      copy: s.journey.copy,
      trip: s.journey.trip,
      constraints: s.journey.puzzle.challenge.constraints,
      best: s.journey.puzzle.paretoFront[0]!.edges.map((e) => e.id),
    });
    if (process.env.RECORD_STORY_REPLAY) {
      const story = ofFamily("visit-stop");
      const moves = story.journey.puzzle.paretoFront[0]!.edges.slice(0, 2).map((e) => [e.id]);
      writeFileSync(path, `${JSON.stringify(describeStory(story, moves), null, 2)}\n`);
    }
    expect(existsSync(path)).toBe(true);
    const recorded = JSON.parse(readFileSync(path, "utf8")) as ReturnType<typeof describeStory>;
    // A fresh world: nothing is cached from the drawing above, as after a reload.
    const reloaded = createWorld(buildIzmirMultiModalBundle().snapshot);
    const { task } = recorded.session;
    const journey = resolveStory(reloaded, task.seed)!;
    const now = { task: { ...task, identity: storyIdentity(journey) }, journey };
    expect(JSON.parse(JSON.stringify(describeStory(now, recorded.session.moves)))).toEqual(recorded);
    const { screen } = restoreSession(reloaded, recorded.session, TODAY);
    expect(screen && toPlaySession(screen)).toEqual(recorded.session);
  });
});
