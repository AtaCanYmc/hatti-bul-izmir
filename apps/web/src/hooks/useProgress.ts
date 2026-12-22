import { useCallback, useState } from "react";
import type { PlayerProgressState } from "../domain.js";
import {
  browserStore,
  loadProgress,
  readIntroDone,
  saveIntroDone,
  saveProgress,
  type KeyValueStore,
} from "../persistence/storage.js";

/** Player progress and the intro flag, kept in memory and written through to storage. */
export function useProgress(initialStore?: KeyValueStore | null) {
  const [store] = useState(() => (initialStore === undefined ? browserStore() : initialStore));
  const [progress, setProgress] = useState(() => loadProgress(store));
  const [introDone, setIntroDone] = useState(() => readIntroDone(store));

  const commitProgress = useCallback(
    (next: PlayerProgressState) => {
      setProgress(next);
      saveProgress(store, next);
    },
    [store],
  );

  const markIntroDone = useCallback(() => {
    setIntroDone(true);
    saveIntroDone(store);
  }, [store]);

  return { progress, introDone, commitProgress, markIntroDone };
}
