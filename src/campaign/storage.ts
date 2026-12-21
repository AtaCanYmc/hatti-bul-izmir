export const STORAGE_SCHEMA_VERSION = 1 as const;
export const STORAGE_KEY = "hatti-bul-izmir:progress:v1" as const;

export interface LevelProgressRecord {
  completed: boolean;
  bestScore: number;
  attempts: number;
}

export interface DailyProgressRecord {
  completed: boolean;
  bestScore: number;
  attempts: number;
}

export interface PlayerProgressState {
  schemaVersion: typeof STORAGE_SCHEMA_VERSION;
  campaignLevels: Record<string, LevelProgressRecord>;
  dailyHistory: Record<string, DailyProgressRecord>;
}

export function createEmptyProgressState(): PlayerProgressState {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    campaignLevels: {},
    dailyHistory: {},
  };
}

/**
 * Safely parses and migrates persisted progress JSON.
 * Recovers gracefully to an empty state on corrupted or incompatible input without throwing.
 */
export function parseProgressState(raw: string | null): {
  state: PlayerProgressState;
  recoveredFromCorruption: boolean;
} {
  if (!raw) {
    return { state: createEmptyProgressState(), recoveredFromCorruption: false };
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      return { state: createEmptyProgressState(), recoveredFromCorruption: true };
    }
    const campaignLevels: Record<string, LevelProgressRecord> = {};
    if (parsed.campaignLevels && typeof parsed.campaignLevels === "object") {
      for (const [k, v] of Object.entries(parsed.campaignLevels as Record<string, unknown>)) {
        if (v && typeof v === "object") {
          const rec = v as Record<string, unknown>;
          if (typeof rec.bestScore === "number" && Number.isFinite(rec.bestScore)) {
            campaignLevels[k] = {
              completed: Boolean(rec.completed),
              bestScore: Math.max(0, Math.round(rec.bestScore)),
              attempts: typeof rec.attempts === "number" && rec.attempts > 0 ? Math.round(rec.attempts) : 1,
            };
          }
        }
      }
    }

    const dailyHistory: Record<string, DailyProgressRecord> = {};
    if (parsed.dailyHistory && typeof parsed.dailyHistory === "object") {
      for (const [k, v] of Object.entries(parsed.dailyHistory as Record<string, unknown>)) {
        if (v && typeof v === "object") {
          const rec = v as Record<string, unknown>;
          if (typeof rec.bestScore === "number" && Number.isFinite(rec.bestScore)) {
            dailyHistory[k] = {
              completed: Boolean(rec.completed),
              bestScore: Math.max(0, Math.round(rec.bestScore)),
              attempts: typeof rec.attempts === "number" && rec.attempts > 0 ? Math.round(rec.attempts) : 1,
            };
          }
        }
      }
    }

    return {
      state: {
        schemaVersion: STORAGE_SCHEMA_VERSION,
        campaignLevels,
        dailyHistory,
      },
      recoveredFromCorruption: false,
    };
  } catch {
    return { state: createEmptyProgressState(), recoveredFromCorruption: true };
  }
}

export function recordCampaignAttempt(
  state: PlayerProgressState,
  levelId: string,
  valid: boolean,
  score: number,
): PlayerProgressState {
  const prev = state.campaignLevels[levelId];
  return {
    ...state,
    campaignLevels: {
      ...state.campaignLevels,
      [levelId]: {
        completed: Boolean(prev?.completed || valid),
        bestScore: Math.max(prev?.bestScore ?? 0, valid ? score : 0),
        attempts: (prev?.attempts ?? 0) + 1,
      },
    },
  };
}

export function recordDailyAttempt(
  state: PlayerProgressState,
  dateKey: string,
  valid: boolean,
  score: number,
): PlayerProgressState {
  const prev = state.dailyHistory[dateKey];
  return {
    ...state,
    dailyHistory: {
      ...state.dailyHistory,
      [dateKey]: {
        completed: Boolean(prev?.completed || valid),
        bestScore: Math.max(prev?.bestScore ?? 0, valid ? score : 0),
        attempts: (prev?.attempts ?? 0) + 1,
      },
    },
  };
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
