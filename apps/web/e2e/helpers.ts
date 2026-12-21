import { expect, type Page, type TestInfo } from "@playwright/test";
import { buildDailyPuzzle, buildIzmirCampaign, STORAGE_KEY } from "../../../src/campaign/index.js";
import { findConstrainedSolutions, generatePuzzle, type Challenge } from "../../../src/challenges/index.js";
import { buildTransportGraph, type GraphEdge } from "../../../src/graph/index.js";
import type { TransitSnapshot } from "../../../src/transit-schema/index.js";
import bundle from "../src/data/izmirBundle.json" with { type: "json" };

/** Fixed clock so the daily puzzle and its storage key are reproducible. */
export const FIXED_NOW = "2026-12-21T09:00:00.000Z";
export const DAILY_KEY = "2026-12-21";
export { STORAGE_KEY };

export const graph = buildTransportGraph((bundle as unknown as { snapshot: TransitSnapshot }).snapshot);
export const campaign = buildIzmirCampaign(graph);

// Mirrors the generator options App.tsx uses for each mode's first seed.
export const challenges = {
  daily: () => buildDailyPuzzle(graph, DAILY_KEY)!.challenge,
  free: () =>
    generatePuzzle(graph, { seed: "serbest-1", mode: "free_journey", minEdges: 2 }).puzzle!.challenge,
  disruption: () =>
    generatePuzzle(graph, {
      seed: "senaryo-korfez-1",
      mode: "scenario",
      templateId: "simulated_disruption",
      minEdges: 2,
    }).puzzle!.challenge,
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

/** Position of an edge in the panel's "next stop" list (same order as graph.outgoing). */
export function nextIndex(edge: GraphEdge): number {
  const idx = (graph.outgoing.get(edge.from) ?? []).findIndex((e) => e.id === edge.id);
  if (idx < 0) throw new Error(`edge ${edge.id} not offered from ${edge.from}`);
  return idx;
}

export async function press(page: Page, testInfo: TestInfo, locator: ReturnType<Page["locator"]>) {
  if (testInfo.project.use.hasTouch) await locator.tap();
  else await locator.click();
}

export async function playEdges(page: Page, testInfo: TestInfo, edges: readonly GraphEdge[]) {
  for (const edge of edges) {
    const row = page.locator(".next-row").nth(nextIndex(edge));
    await expect(row).toContainText(stopName(edge.to));
    await press(page, testInfo, row);
  }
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

export async function openApp(page: Page) {
  await page.clock.setFixedTime(new Date(FIXED_NOW));
  // Deterministic clipboard across engines (WebKit/Firefox lack permission grants).
  await page.addInitScript(() => {
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (t: string) => void w.__copied.push(t) },
    });
  });
  await page.goto("./");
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
