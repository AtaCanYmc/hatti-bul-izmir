import { formatShareableDailyResult, type MasteryTier } from "../domain.js";

type Score = Parameters<typeof formatShareableDailyResult>[1];

/** The address the game is played at: the page's folder, without query or hash (the build uses base "./"). */
export function playUrl(): string {
  return new URL("./", window.location.href).href;
}

/** The daily share text, ending with the play URL so friends can open the game (F22). */
export function dailyShareText(dateKey: string, score: Score, mastery: MasteryTier): string {
  return `${formatShareableDailyResult(dateKey, score, mastery)}\n${playUrl()}`;
}
