import type { TransitMode } from "../transit-schema/index.js";
import { evaluateUnlockedAchievements } from "./achievements.js";
import type { MasteryTier } from "./mastery.js";

export const STORAGE_SCHEMA_VERSION = 2 as const;
export const STORAGE_KEY = "hatti-bul-izmir:progress:v2" as const;
export const LEGACY_V1_STORAGE_KEY = "hatti-bul-izmir:progress:v1" as const;

/**
 * Campaign levels whose puzzle was replaced, by the revision that replaced them (D-020). Saved
 * progress from an older revision keeps "completed" on these levels (so unlocks stay) but loses its
 * best score and mastery, which belonged to the old puzzle.
 */
export const CAMPAIGN_REVISIONS: Readonly<Record<number, readonly string[]>> = {
  2: ["konak-1", "konak-2", "konak-3", "bornova-1", "bornova-2", "bornova-4", "bornova-5", "korfez-2", "korfez-6"],
};
export const CAMPAIGN_REVISION = 2 as const;

export interface LevelProgressRecord {
  completed: boolean;
  bestScore: number;
  bestMastery: MasteryTier;
  attempts: number;
}

export interface DailyProgressRecord {
  completed: boolean;
  bestScore: number;
  bestMastery: MasteryTier;
  attempts: number;
}

export interface DailyStreakState {
  current: number;
  best: number;
  lastDateKey: string | null;
}

export interface PlayerProgressState {
  schemaVersion: typeof STORAGE_SCHEMA_VERSION;
  /** The campaign revision this progress was last brought up to (see CAMPAIGN_REVISIONS). */
  campaignRevision: number;
  campaignLevels: Record<string, LevelProgressRecord>;
  dailyHistory: Record<string, DailyProgressRecord>;
  visitedStopIds: string[];
  modeUsageCounts: Partial<Record<TransitMode, number>>;
  totalCompletedMissions: number;
  completedDisruptions: number;
  completedMultimodal2Plus: number;
  zeroTransferMasteryCount: number;
  dailyStreak: DailyStreakState;
  unlockedAchievements: string[];
}

export interface JourneyCompletionContext {
  valid: boolean;
  score: number;
  mastery: MasteryTier;
  visitedStops: readonly string[];
  usedModes: readonly TransitMode[];
  transferCount: number;
  simulatedDisruption: boolean;
}

export function createEmptyProgressState(): PlayerProgressState {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    campaignRevision: CAMPAIGN_REVISION,
    campaignLevels: {},
    dailyHistory: {},
    visitedStopIds: [],
    modeUsageCounts: {},
    totalCompletedMissions: 0,
    completedDisruptions: 0,
    completedMultimodal2Plus: 0,
    zeroTransferMasteryCount: 0,
    dailyStreak: { current: 0, best: 0, lastDateKey: null },
    unlockedAchievements: [],
  };
}

function isNextCalendarDay(prevDateKey: string, nextDateKey: string): boolean {
  const prevMs = Date.parse(`${prevDateKey}T00:00:00Z`);
  const nextMs = Date.parse(`${nextDateKey}T00:00:00Z`);
  if (!Number.isFinite(prevMs) || !Number.isFinite(nextMs)) return false;
  return Math.round((nextMs - prevMs) / 86_400_000) === 1;
}

export function computeDailyStreak(
  dailyHistory: Record<string, DailyProgressRecord>,
): DailyStreakState {
  const completedDays = Object.entries(dailyHistory)
    .filter(([, rec]) => rec.completed)
    .map(([key]) => key)
    .sort((a, b) => a.localeCompare(b));

  if (completedDays.length === 0) {
    return { current: 0, best: 0, lastDateKey: null };
  }

  let best = 1;
  let run = 1;
  for (let i = 1; i < completedDays.length; i++) {
    if (isNextCalendarDay(completedDays[i - 1]!, completedDays[i]!)) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  return {
    current: run,
    best,
    lastDateKey: completedDays[completedDays.length - 1]!,
  };
}

function clampMastery(val: unknown, completed: boolean): MasteryTier {
  if (val === 0 || val === 1 || val === 2 || val === 3) return val;
  return completed ? 1 : 0;
}

/**
 * Safely parses and migrates v1 or v2 progress JSON into v2 PlayerProgressState.
 * Recovers gracefully to an empty state on corrupted JSON without throwing.
 */
export function parseProgressState(raw: string | null): {
  state: PlayerProgressState;
  recoveredFromCorruption: boolean;
  migratedFromV1: boolean;
} {
  if (!raw) {
    return {
      state: createEmptyProgressState(),
      recoveredFromCorruption: false,
      migratedFromV1: false,
    };
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      return {
        state: createEmptyProgressState(),
        recoveredFromCorruption: true,
        migratedFromV1: false,
      };
    }

    const migratedFromV1 = parsed.schemaVersion === 1;
    const campaignLevels: Record<string, LevelProgressRecord> = {};
    if (parsed.campaignLevels && typeof parsed.campaignLevels === "object") {
      for (const [k, v] of Object.entries(parsed.campaignLevels as Record<string, unknown>)) {
        if (v && typeof v === "object") {
          const rec = v as Record<string, unknown>;
          if (typeof rec.bestScore === "number" && Number.isFinite(rec.bestScore)) {
            const completed = Boolean(rec.completed);
            campaignLevels[k] = {
              completed,
              bestScore: Math.max(0, Math.round(rec.bestScore)),
              bestMastery: clampMastery(rec.bestMastery, completed),
              attempts:
                typeof rec.attempts === "number" && rec.attempts > 0 ? Math.round(rec.attempts) : 1,
            };
          }
        }
      }
    }

    // Saves without a revision predate CAMPAIGN_REVISIONS: revision 1. So does a value this version
    // cannot have written (not an integer from 1 to CAMPAIGN_REVISION): it is not trusted.
    const rawRevision = parsed.campaignRevision;
    const savedRevision =
      typeof rawRevision === "number" && Number.isInteger(rawRevision) && rawRevision >= 1 && rawRevision <= CAMPAIGN_REVISION
        ? rawRevision
        : 1;
    // Only the known revisions are walked, never a count from the saved value.
    for (const [revision, levelIds] of Object.entries(CAMPAIGN_REVISIONS)) {
      if (Number(revision) <= savedRevision || Number(revision) > CAMPAIGN_REVISION) continue;
      for (const levelId of levelIds) {
        const rec = campaignLevels[levelId];
        if (rec) campaignLevels[levelId] = { ...rec, bestScore: 0, bestMastery: 0 };
      }
    }

    const dailyHistory: Record<string, DailyProgressRecord> = {};
    if (parsed.dailyHistory && typeof parsed.dailyHistory === "object") {
      for (const [k, v] of Object.entries(parsed.dailyHistory as Record<string, unknown>)) {
        if (v && typeof v === "object") {
          const rec = v as Record<string, unknown>;
          if (typeof rec.bestScore === "number" && Number.isFinite(rec.bestScore)) {
            const completed = Boolean(rec.completed);
            dailyHistory[k] = {
              completed,
              bestScore: Math.max(0, Math.round(rec.bestScore)),
              bestMastery: clampMastery(rec.bestMastery, completed),
              attempts:
                typeof rec.attempts === "number" && rec.attempts > 0 ? Math.round(rec.attempts) : 1,
            };
          }
        }
      }
    }

    const visitedStopIds = Array.isArray(parsed.visitedStopIds)
      ? Array.from(new Set(parsed.visitedStopIds.filter((x): x is string => typeof x === "string"))).sort()
      : [];

    const modeUsageCounts: Partial<Record<TransitMode, number>> = {};
    if (parsed.modeUsageCounts && typeof parsed.modeUsageCounts === "object") {
      for (const m of ["bus", "ferry", "metro", "rail", "tram"] as const) {
        const val = (parsed.modeUsageCounts as Record<string, unknown>)[m];
        if (typeof val === "number" && Number.isFinite(val) && val > 0) {
          modeUsageCounts[m] = Math.round(val);
        }
      }
    }

    const baseState: PlayerProgressState = {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      campaignRevision: CAMPAIGN_REVISION,
      campaignLevels,
      dailyHistory,
      visitedStopIds,
      modeUsageCounts,
      totalCompletedMissions:
        typeof parsed.totalCompletedMissions === "number" && parsed.totalCompletedMissions >= 0
          ? Math.round(parsed.totalCompletedMissions)
          : Object.values(campaignLevels).filter((l) => l.completed).length +
            Object.values(dailyHistory).filter((d) => d.completed).length,
      completedDisruptions:
        typeof parsed.completedDisruptions === "number" && parsed.completedDisruptions >= 0
          ? Math.round(parsed.completedDisruptions)
          : 0,
      completedMultimodal2Plus:
        typeof parsed.completedMultimodal2Plus === "number" && parsed.completedMultimodal2Plus >= 0
          ? Math.round(parsed.completedMultimodal2Plus)
          : 0,
      zeroTransferMasteryCount:
        typeof parsed.zeroTransferMasteryCount === "number" && parsed.zeroTransferMasteryCount >= 0
          ? Math.round(parsed.zeroTransferMasteryCount)
          : 0,
      dailyStreak: computeDailyStreak(dailyHistory),
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((x): x is string => typeof x === "string")
        : [],
    };

    baseState.unlockedAchievements = evaluateUnlockedAchievements(baseState);
    return {
      state: baseState,
      recoveredFromCorruption: false,
      migratedFromV1,
    };
  } catch {
    return {
      state: createEmptyProgressState(),
      recoveredFromCorruption: true,
      migratedFromV1: false,
    };
  }
}

function applyJourneyStats(
  state: PlayerProgressState,
  ctx?: JourneyCompletionContext,
): PlayerProgressState {
  if (!ctx || !ctx.valid) return state;

  const visited = new Set(state.visitedStopIds);
  for (const s of ctx.visitedStops) visited.add(s);

  const modeUsageCounts = { ...state.modeUsageCounts };
  for (const m of ctx.usedModes) {
    modeUsageCounts[m] = (modeUsageCounts[m] ?? 0) + 1;
  }

  const next: PlayerProgressState = {
    ...state,
    visitedStopIds: Array.from(visited).sort((a, b) => a.localeCompare(b)),
    modeUsageCounts,
    totalCompletedMissions: state.totalCompletedMissions + 1,
    completedDisruptions: state.completedDisruptions + (ctx.simulatedDisruption ? 1 : 0),
    completedMultimodal2Plus: state.completedMultimodal2Plus + (ctx.transferCount >= 2 ? 1 : 0),
    zeroTransferMasteryCount:
      state.zeroTransferMasteryCount + (ctx.transferCount === 0 && ctx.mastery === 3 ? 1 : 0),
  };
  next.unlockedAchievements = evaluateUnlockedAchievements(next);
  return next;
}

/**
 * A finished task outside the campaign and the daily (Free Journey,
 * Disruption): only the journal stats and achievements change. Invalid routes
 * change nothing. The intro tour is not recorded at all (D-018).
 */
export function recordJourneyCompletion(
  state: PlayerProgressState,
  ctx: JourneyCompletionContext,
): PlayerProgressState {
  return applyJourneyStats(state, ctx);
}

export function recordCampaignAttempt(
  state: PlayerProgressState,
  levelId: string,
  valid: boolean,
  score: number,
  mastery: MasteryTier = valid ? 1 : 0,
  ctx?: JourneyCompletionContext,
): PlayerProgressState {
  const prev = state.campaignLevels[levelId];
  const updated: PlayerProgressState = {
    ...state,
    campaignLevels: {
      ...state.campaignLevels,
      [levelId]: {
        completed: Boolean(prev?.completed || valid),
        bestScore: Math.max(prev?.bestScore ?? 0, valid ? score : 0),
        bestMastery: Math.max(prev?.bestMastery ?? 0, valid ? mastery : 0) as MasteryTier,
        attempts: (prev?.attempts ?? 0) + 1,
      },
    },
  };
  const withStats = applyJourneyStats(updated, ctx);
  withStats.unlockedAchievements = evaluateUnlockedAchievements(withStats);
  return withStats;
}

export function recordDailyAttempt(
  state: PlayerProgressState,
  dateKey: string,
  valid: boolean,
  score: number,
  mastery: MasteryTier = valid ? 1 : 0,
  ctx?: JourneyCompletionContext,
): PlayerProgressState {
  const prev = state.dailyHistory[dateKey];
  const nextDailyHistory: Record<string, DailyProgressRecord> = {
    ...state.dailyHistory,
    [dateKey]: {
      completed: Boolean(prev?.completed || valid),
      bestScore: Math.max(prev?.bestScore ?? 0, valid ? score : 0),
      bestMastery: Math.max(prev?.bestMastery ?? 0, valid ? mastery : 0) as MasteryTier,
      attempts: (prev?.attempts ?? 0) + 1,
    },
  };
  const updated: PlayerProgressState = {
    ...state,
    dailyHistory: nextDailyHistory,
    dailyStreak: computeDailyStreak(nextDailyHistory),
  };
  const withStats = applyJourneyStats(updated, ctx);
  withStats.unlockedAchievements = evaluateUnlockedAchievements(withStats);
  return withStats;
}

export function isCampaignLevelUnlocked(
  state: PlayerProgressState,
  levelIdsInOrder: readonly string[],
  levelId: string,
): boolean {
  const idx = levelIdsInOrder.indexOf(levelId);
  if (idx <= 0) return true;
  const prevId = levelIdsInOrder[idx - 1]!;
  return Boolean(state.campaignLevels[prevId]?.completed);
}
