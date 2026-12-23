import { expect, type Page, type TestInfo } from "@playwright/test";
import { buildDailyPuzzle, buildIntroPuzzle, buildIzmirCampaign, STORAGE_KEY } from "../../../src/campaign/index.js";
import { findConstrainedSolutions, type Challenge } from "../../../src/challenges/index.js";
import { buildTransportGraph, type GraphEdge } from "../../../src/graph/index.js";
import { listMoveOptions } from "../../../src/routing/index.js";
import type { TransitSnapshot } from "../../../src/transit-schema/index.js";
import bundle from "../src/data/izmirBundle.json" with { type: "json" };
import { resolvePuzzle } from "../src/game/puzzle.js";
import { createWorld } from "../src/game/world.js";

/** Fixed clock so the daily puzzle and its storage key are reproducible. */
export const FIXED_NOW = "2026-12-21T09:00:00.000Z";
export const DAILY_KEY = "2026-12-21";
export { STORAGE_KEY };

const snapshot = (bundle as unknown as { snapshot: TransitSnapshot }).snapshot;
export const graph = buildTransportGraph(snapshot);
export const campaign = buildIzmirCampaign(graph);
const world = createWorld(snapshot);

// The app's own task resolution, so the tests play exactly what each mode shows (n is 1-based).
export const challenges = {
  daily: (dateKey = DAILY_KEY) => buildDailyPuzzle(graph, dateKey)!.challenge,
  free: (n = 1) => resolvePuzzle(world, { kind: "generated", mode: "free_journey", seedIndex: n - 1, difficulty: undefined })!.challenge,
  disruption: () => resolvePuzzle(world, { kind: "generated", mode: "scenario", seedIndex: 0, difficulty: undefined })!.challenge,
  intro: () => buildIntroPuzzle(graph)!.challenge,
  campaign: (index: number) => campaign.chapters.flatMap((c) => c.levels)[index]!.challenge,
};

export function solve(challenge: Challenge): GraphEdge[] {
  const result = findConstrainedSolutions(graph, {
    ...challenge.constraints,
    startStopId: challenge.startStopId,
    targetStopId: challenge.destinationStopId,
  });
  const best = result.solutions[0];
  if (!best) throw new Error(`unsolvable challenge ${challenge.id}`);
  return [...best.edges];
}

export function stopName(stopId: string): string {
  return graph.nodes.get(stopId)!.stop.name;
}

/** Same choice in the panel: same target stop, and the same line for route steps. */
function sameStep(a: GraphEdge, b: GraphEdge): boolean {
  if (a.kind !== b.kind || a.to !== b.to) return false;
  return a.kind === "transfer" || (b.kind === "route" && a.routeId === b.routeId);
}

export interface PlannedMove {
  /** Position of the option in the panel's "next stop" list. */
  index: number;
  /** Edges the move records: the chosen edge plus the forced ride. */
  edges: GraphEdge[];
}

/**
 * Turns the solver's route into the moves a player makes, using the same option
 * list the app shows (deduplicated steps, forced rides along one line).
 */
export function planMoves(challenge: Challenge, route: readonly GraphEdge[] = solve(challenge)): PlannedMove[] {
  const haltStopIds = new Set([challenge.destinationStopId, ...(challenge.constraints.requiredStopIds ?? [])]);
  const closedStopIds = new Set(challenge.constraints.forbiddenStopIds ?? []);
  const visited = [challenge.startStopId];
  const plan: PlannedMove[] = [];
  for (let i = 0; i < route.length; ) {
    const edge = route[i]!;
    const options = listMoveOptions(graph, edge.from, {
      visitedStopIds: new Set(visited),
      haltStopIds,
      closedStopIds,
    });
    const index = options.findIndex((o) => sameStep(o.edges[0]!, edge));
    if (index < 0) throw new Error(`step to ${edge.to} not offered from ${edge.from}`);
    const option = options[index]!;
    option.edges.forEach((e, k) => {
      if (route[i + k]?.to !== e.to) throw new Error(`ride leaves the solved route at ${e.to}`);
    });
    plan.push({ index, edges: option.edges });
    for (const e of option.edges) visited.push(e.to);
    i += option.edges.length;
  }
  return plan;
}

/** Plays the solved route (or its first `maxMoves` moves); returns how many moves were made. */
export async function playEdges(page: Page, testInfo: TestInfo, challenge: Challenge, maxMoves = Infinity, route?: readonly GraphEdge[]) {
  const plan = planMoves(challenge, route).slice(0, maxMoves);
  for (const move of plan) {
    const row = page.locator(".next-row").nth(move.index);
    await expect(row).toContainText(stopName(move.edges[move.edges.length - 1]!.to));
    await press(page, testInfo, row);
  }
  return plan.length;
}

export async function press(page: Page, testInfo: TestInfo, locator: ReturnType<Page["locator"]>) {
  if (testInfo.project.use.hasTouch) await locator.tap();
  else await locator.click();
}


/** Collects uncaught exceptions and console errors; WebGL driver perf notes are warnings, not errors. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** `runningClock` installs a controllable clock (timers advance with `page.clock`) instead of a frozen one. */
export async function openApp(page: Page, options: { runningClock?: string; path?: string } = {}) {
  if (options.runningClock) await page.clock.install({ time: new Date(options.runningClock) });
  else await page.clock.setFixedTime(new Date(FIXED_NOW));
  // Deterministic clipboard across engines (WebKit/Firefox lack permission grants).
  await page.addInitScript(() => {
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (t: string) => void w.__copied.push(t) },
    });
  });
  await page.goto(options.path ?? "./");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

export async function readProgress(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), STORAGE_KEY);
}
