import { generatePuzzle, type GeneratedPuzzle, type ScoreResult } from "../challenges/index.js";
import type { TransportGraph } from "../graph/index.js";

/**
 * Returns the canonical YYYY-MM-DD daily challenge key in Europe/Istanbul timezone.
 */
export function getIstanbulDailyDateKey(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

/**
 * Deterministically builds the Daily Challenge for a given Europe/Istanbul date key (YYYY-MM-DD).
 */
export function buildDailyPuzzle(
  graph: TransportGraph,
  dateKey: string = getIstanbulDailyDateKey(),
): GeneratedPuzzle | null {
  const outcome = generatePuzzle(graph, {
    seed: `daily-${dateKey}`,
    mode: "daily",
    minEdges: 3,
    maxEdges: 14,
  });
  return outcome.puzzle;
}

/**
 * Formats a compact, spoiler-free Turkish shareable summary (no stop IDs or route spoilers).
 */
export function formatShareableDailyResult(dateKey: string, score: ScoreResult): string {
  const steps = score.validation.edges.length;
  const transfers = score.validation.transferCount;
  const status = score.valid ? `Puan: ${score.totalScore}` : "Tamamlanamadı";
  return `HATTI BUL: İzmir (${dateKey}) | ${status} | ${steps} adım · ${transfers} aktarma`;
}
