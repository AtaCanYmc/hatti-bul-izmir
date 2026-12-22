import { describe, expect, it } from "vitest";
import {
  buildDailyPuzzle,
  buildIntroPuzzle,
  buildIzmirCampaign,
  explainParetoTradeoffTr,
  formatShareableDailyResult,
  getProgressiveHint,
} from "../src/campaign/index.js";
import { scorePlayerRoute, solveChallenge, type Challenge } from "../src/challenges/index.js";
import { buildTransportGraph, type GraphEdge } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { listMoveOptions, validatePlayerRoute } from "../src/routing/index.js";

const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);

/** Plays the reference route through the option list the app shows; returns the moves made. */
function playByOptions(c: Challenge): GraphEdge[][] {
  const route = solveChallenge(graph, c).reference!.edges;
  const rules = {
    haltStopIds: new Set([c.destinationStopId, ...(c.constraints.requiredStopIds ?? [])]),
    closedStopIds: new Set(c.constraints.forbiddenStopIds ?? []),
  };
  const visited = [c.startStopId];
  const moves: GraphEdge[][] = [];
  for (let i = 0; i < route.length; ) {
    const step = route[i]!;
    const options = listMoveOptions(graph, step.from, { ...rules, visitedStopIds: new Set(visited) });
    const keys = options.map((o) => { const e = o.edges[0]!; return `${e.kind === "route" ? e.routeId : "transfer"}>${e.to}`; });
    expect(new Set(keys).size).toBe(keys.length);
    expect(options.every((o) => !visited.includes(o.edges[0]!.to))).toBe(true);
    const option = options.find((o) => {
      const e = o.edges[0]!;
      return e.kind === step.kind && e.to === step.to && (e.kind === "transfer" || (step.kind === "route" && e.routeId === step.routeId));
    })!;
    expect(option, `step to ${step.to}`).toBeDefined();
    expect(option.closed).toBe(false);
    option.edges.forEach((e, k) => expect(e.to).toBe(route[i + k]!.to));
    moves.push(option.edges);
    for (const e of option.edges) visited.push(e.to);
    i += option.edges.length;
  }
  return moves;
}

describe("M13 rides: forced stretches collapse into one move", () => {
  const levels = buildIzmirCampaign(graph).chapters.flatMap((ch) => ch.levels);
  const tasks: Challenge[] = [...levels.map((l) => l.challenge), buildDailyPuzzle(graph, "2026-12-21")!.challenge];

  it("every campaign level and the daily task stay solvable move by move, with the same score", () => {
    let edges = 0;
    let moves = 0;
    for (const c of tasks) {
      const played = playByOptions(c);
      const flat = played.flat().map((e) => e.id);
      const score = scorePlayerRoute(graph, c, flat);
      expect(score.valid, c.id).toBe(true);
      expect(score.validation.totalCost).toBe(c.baseline.totalCost);
      edges += flat.length;
      moves += played.length;
    }
    // Rides must actually remove forced clicks across the 31 tasks.
    expect(moves).toBeLessThan(edges * 0.6);
  });

  it("a ride never enters a closed stop", () => {
    const c = tasks.find((t) => (t.constraints.forbiddenStopIds ?? []).length > 0)!;
    const closed = new Set(c.constraints.forbiddenStopIds);
    for (const stop of graph.nodes.keys()) {
      for (const o of listMoveOptions(graph, stop, { visitedStopIds: new Set(), haltStopIds: new Set(), closedStopIds: closed })) {
        expect(o.edges.slice(1).some((e) => closed.has(e.to)) || (o.edges.length > 1 && closed.has(o.edges[0]!.to))).toBe(false);
      }
    }
  });
});

describe("M13 hints along the reference route", () => {
  const levels = buildIzmirCampaign(graph).chapters.flatMap((ch) => ch.levels);
  const tasks: Challenge[] = [...levels.map((l) => l.challenge), buildDailyPuzzle(graph, "2026-12-21")!.challenge];

  it("never claim no path, and hint 3 names a stop the player can select", () => {
    for (const c of tasks) {
      const rules = {
        haltStopIds: new Set([c.destinationStopId, ...(c.constraints.requiredStopIds ?? [])]),
        closedStopIds: new Set(c.constraints.forbiddenStopIds ?? []),
      };
      const visited = [c.startStopId];
      for (const move of playByOptions(c)) {
        const at = visited[visited.length - 1]!;
        const hint = getProgressiveHint(graph, c, at, 3, visited);
        expect(hint, `${c.id} at ${at}`).not.toContain("bulunamadı");
        const selectable = listMoveOptions(graph, at, { ...rules, visitedStopIds: new Set(visited) })
          .filter((o) => !o.closed)
          .map((o) => graph.nodes.get(o.edges[o.edges.length - 1]!.to)!.stop.name);
        expect(selectable.some((name) => hint.endsWith(`${name}.`)), `${c.id}: ${hint} vs ${selectable.join(", ")}`).toBe(true);
        for (const e of move) visited.push(e.to);
      }
    }
  });
});

describe("M13 player-facing copy and feedback", () => {
  const daily = buildDailyPuzzle(graph, "2026-12-21")!.challenge;
  const route = solveChallenge(graph, daily).reference!.edges.map((e) => e.id);
  const score = scorePlayerRoute(graph, daily, route);

  it("visual daily share shows mastery and modes but no stop names", () => {
    const text = formatShareableDailyResult("2026-12-21", score, 3);
    expect(text.split("\n")).toHaveLength(3);
    expect(text).toContain("◆◆◆");
    for (const id of [daily.startStopId, daily.destinationStopId]) {
      expect(text).not.toContain(id);
      expect(text).not.toContain(graph.nodes.get(id)!.stop.name);
    }
    // Without a tier the one-line format is unchanged.
    expect(formatShareableDailyResult("2026-12-21", score)).not.toContain("\n");
  });

  it("trade-off note quotes the player's own transfer count", () => {
    const fake = { ...score, validation: { ...score.validation, totalCost: 999_999, transferCount: 0 } };
    const front = [
      { ...solveChallenge(graph, daily).reference!, totalCost: 100, transferCount: 3 },
      { ...solveChallenge(graph, daily).reference!, totalCost: 500, transferCount: 1 },
    ];
    expect(explainParetoTradeoffTr(fake, front)).toContain("(0 aktarma)");
  });

  it("hints never route back through stops already on the route", () => {
    const ref = solveChallenge(graph, daily).reference!;
    const at = ref.stopIds[2]!;
    const visited = ref.stopIds.slice(0, 3);
    const hint = getProgressiveHint(graph, daily, at, 3, visited);
    for (const id of visited.slice(0, 2)) expect(hint).not.toContain(graph.nodes.get(id)!.stop.name);
  });

  it("validation errors name the stop they are about", () => {
    const c = buildIzmirCampaign(graph).chapters.flatMap((ch) => ch.levels).find((l) => l.challenge.constraints.forbiddenStopIds?.length)?.challenge;
    if (!c) return;
    const closed = c.constraints.forbiddenStopIds![0]!;
    const out = graph.outgoing.get(closed)?.[0];
    if (!out) return;
    const res = validatePlayerRoute(graph, [out.id], { ...c.constraints, startStopId: closed, targetStopId: out.to });
    expect(res.errors.find((e) => e.code === "FORBIDDEN_STOP_VISITED")?.stopId).toBe(closed);
  });
});

describe("M13 first-time introduction", () => {
  it("is a short metro + tram trip with one transfer, real choices and no closures", () => {
    const intro = buildIntroPuzzle(graph)!;
    expect(intro).not.toBeNull();
    expect(intro.simulatedDisruption).toBe(false);
    expect(intro.challenge.constraints.forbiddenStopIds ?? []).toEqual([]);
    expect(intro.difficulty).not.toBe("hard");
    const ref = solveChallenge(graph, intro.challenge).reference!;
    expect(ref.transferCount).toBe(1);
    expect(ref.usedModes).not.toContain("bus");
    const moves = playByOptions(intro.challenge);
    expect(moves.length).toBeGreaterThanOrEqual(2);
    expect(moves.length).toBeLessThanOrEqual(5);
  });
});
