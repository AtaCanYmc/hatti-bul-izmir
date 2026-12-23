import { describe, expect, it } from "vitest";
import { LEGACY_V1_STORAGE_KEY, parseProgressState, STORAGE_KEY } from "../src/campaign/index.js";
import {
  INTRO_STORAGE_KEY,
  loadProgress,
  readIntroDone,
  readRecentStories,
  RECENT_STORIES_KEY,
  saveIntroDone,
  saveProgress,
  saveRecentStories,
  type KeyValueStore,
} from "../apps/web/src/persistence/storage.js";

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}
const throwing: KeyValueStore = {
  getItem: () => {
    throw new DOMException("blocked", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("full", "QuotaExceededError");
  },
};
const fresh = parseProgressState(null).state;

describe("web progress persistence", () => {
  it("round-trips saved progress", () => {
    const store = memoryStore();
    const progress = { ...fresh, totalCompletedMissions: 3 };
    expect(saveProgress(store, progress)).toBe(true);
    expect(loadProgress(store).totalCompletedMissions).toBe(3);
  });

  it("falls back to a fresh profile on corrupted, missing or unreadable storage", () => {
    expect(loadProgress(memoryStore({ [STORAGE_KEY]: "{not json" }))).toEqual(fresh);
    expect(loadProgress(memoryStore({ [STORAGE_KEY]: JSON.stringify({ campaignLevels: 42 }) }))).toEqual(fresh);
    expect(loadProgress(memoryStore())).toEqual(fresh);
    expect(loadProgress(throwing)).toEqual(fresh);
    expect(loadProgress(null)).toEqual(fresh);
  });

  it("migrates v1 progress when there is no v2 record", () => {
    const v1 = JSON.stringify({ completedLevels: [] });
    expect(loadProgress(memoryStore({ [LEGACY_V1_STORAGE_KEY]: v1 }))).toEqual(parseProgressState(v1).state);
  });

  it("reports failed writes instead of throwing (quota, private mode, no storage)", () => {
    expect(saveProgress(throwing, fresh)).toBe(false);
    expect(saveProgress(null, fresh)).toBe(false);
    expect(saveIntroDone(throwing)).toBe(false);
  });

  it("keeps a bounded recent-story list, and treats anything unreadable as none", () => {
    const store = memoryStore();
    expect(saveRecentStories(store, ["a", "b", "c"])).toBe(true);
    expect(readRecentStories(store, 2)).toEqual(["b", "c"]);
    for (const raw of ["{not json", "7", "null", '{"a":1}']) {
      expect(readRecentStories(memoryStore({ [RECENT_STORIES_KEY]: raw }), 2)).toEqual([]);
    }
    expect(readRecentStories(memoryStore({ [RECENT_STORIES_KEY]: '["a",3,null]' }), 9)).toEqual(["a"]);
    expect(readRecentStories(throwing, 2)).toEqual([]);
    expect(readRecentStories(null, 2)).toEqual([]);
    expect(saveRecentStories(throwing, ["a"])).toBe(false);
  });

  it("remembers the finished intro", () => {
    const store = memoryStore();
    expect(readIntroDone(store)).toBe(false);
    saveIntroDone(store);
    expect(store.data[INTRO_STORAGE_KEY]).toBe("1");
    expect(readIntroDone(store)).toBe(true);
    expect(readIntroDone(throwing)).toBe(false);
  });
});
