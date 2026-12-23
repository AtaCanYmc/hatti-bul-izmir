import { LEGACY_V1_STORAGE_KEY, parseProgressState, STORAGE_KEY, type PlayerProgressState } from "../domain.js";

/** The slice of the Web Storage API the game needs; injectable for tests. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const INTRO_STORAGE_KEY = "hatti-bul-izmir:intro-done";
export const RECENT_STORIES_KEY = "hatti-bul-izmir:recent-stories";

/** localStorage, or null where reading it throws (blocked cookies, sandboxed frames). */
export function browserStore(): KeyValueStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Saved progress, migrated from v1 if needed; a fresh profile on any failure. */
export function loadProgress(store: KeyValueStore | null): PlayerProgressState {
  try {
    const v2 = store?.getItem(STORAGE_KEY) ?? null;
    if (v2) return parseProgressState(v2).state;
    return parseProgressState(store?.getItem(LEGACY_V1_STORAGE_KEY) ?? null).state;
  } catch {
    return parseProgressState(null).state;
  }
}

/** Returns false when the write failed (quota, private mode); the session keeps its in-memory state. */
export function saveProgress(store: KeyValueStore | null, progress: PlayerProgressState): boolean {
  return write(store, STORAGE_KEY, JSON.stringify(progress));
}

export function readIntroDone(store: KeyValueStore | null): boolean {
  try {
    return store?.getItem(INTRO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveIntroDone(store: KeyValueStore | null): boolean {
  return write(store, INTRO_STORAGE_KEY, "1");
}

/** Keys of the last few stories, newest last, at most `limit`. Anything unreadable counts as no history. */
export function readRecentStories(store: KeyValueStore | null, limit: number): string[] {
  try {
    const raw: unknown = JSON.parse(store?.getItem(RECENT_STORIES_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((k): k is string => typeof k === "string").slice(-limit) : [];
  } catch {
    return [];
  }
}

export function saveRecentStories(store: KeyValueStore | null, keys: readonly string[]): boolean {
  return write(store, RECENT_STORIES_KEY, JSON.stringify(keys));
}

function write(store: KeyValueStore | null, key: string, value: string): boolean {
  if (!store) return false;
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
