import { buildPinnedPuzzle, generatePuzzle, type GeneratedPuzzle, type ScoreResult } from "../challenges/index.js";
import type { TransportGraph } from "../graph/index.js";
import type { TransitMode } from "../transit-schema/index.js";
import { MASTERY_LABELS_TR, type MasteryTier } from "./mastery.js";
import { PINNED_DAILIES } from "./pinnedPuzzles.js";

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
  const pin = PINNED_DAILIES[dateKey];
  const pinned = pin ? buildPinnedPuzzle(graph, pin) : null;
  if (pinned) return pinned;
  const outcome = generatePuzzle(graph, {
    seed: `daily-${dateKey}`,
    mode: "daily",
    minEdges: 3,
    maxEdges: 14,
  });
  return outcome.puzzle;
}

/** One square per mode used, in a fixed order, so the share never reveals the route sequence. */
const SHARE_MODE_ORDER: ReadonlyArray<[TransitMode, string]> = [
  ["metro", "🟦"],
  ["rail", "🟥"],
  ["tram", "🟩"],
  ["ferry", "🌊"],
  ["bus", "🟫"],
];

/**
 * Formats a compact, spoiler-free Turkish shareable summary (no stop IDs or route spoilers).
 * With a mastery tier it adds a visual line: mastery diamonds and the set of modes used.
 */
export function formatShareableDailyResult(dateKey: string, score: ScoreResult, mastery?: MasteryTier): string {
  const steps = score.validation.edges.length;
  const transfers = score.validation.transferCount;
  const status = score.valid ? `Puan: ${score.totalScore}` : "Tamamlanamadı";
  const head = `HATTI BUL: İzmir (${dateKey}) | ${status} | ${steps} durak · ${transfers} aktarma`;
  if (mastery === undefined) return head;
  const diamonds = "◆".repeat(mastery) + "◇".repeat(3 - mastery);
  const used = new Set(score.validation.usedModes);
  const modes = SHARE_MODE_ORDER.filter(([m]) => used.has(m)).map(([, sq]) => sq).join("");
  return `${head}\n${diamonds} ${MASTERY_LABELS_TR[mastery]}\n${modes}`;
}
