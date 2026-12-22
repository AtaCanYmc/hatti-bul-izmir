import { describe, expect, it } from "vitest";
import { createInitialState, EMPTY_ATTEMPT, gameReducer } from "../apps/web/src/game/reducer.js";
import type { GameAction, GameState, Outcome, Task } from "../apps/web/src/game/types.js";

const DAILY: Task = { kind: "daily", dateKey: "2026-12-21" };
const FREE: Task = { kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: undefined };
const OUTCOME = { mastery: 2, tradeoffNote: "", masteryReason: "", score: { valid: true } } as unknown as Outcome;

function run(...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, createInitialState("2026-12-20"));
}
const move = (id: string): GameAction => ({ type: "move", edgeIds: [id], announcement: `${id}.` });
const planning = (task: Task = DAILY) => run({ type: "startTask", task }, { type: "begin" });

describe("web game reducer: screen transitions", () => {
  it("home → briefing → planning → results → home", () => {
    const s = run(
      { type: "startTask", task: DAILY },
      { type: "begin" },
      move("e1"),
      { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." },
      { type: "goHome" },
    );
    expect(s.screen).toEqual({ name: "home" });
    expect(s.completions).toBe(1);
  });

  it("starting a daily task pins the date it was started for", () => {
    expect(run({ type: "startTask", task: DAILY }).todayKey).toBe("2026-12-21");
  });

  it("every task starts with a fresh attempt: no moves, hints or hint text carried over", () => {
    let s = planning(FREE);
    s = [move("a"), { type: "hint", text: "İpucu 1" } as GameAction, { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." } as GameAction].reduce(
      gameReducer,
      s,
    );
    s = gameReducer(gameReducer(s, { type: "nextTask" }), { type: "begin" });
    expect(s.screen.name === "planning" && s.screen.attempt).toEqual(EMPTY_ATTEMPT);
    expect(s.screen.name === "planning" && s.screen.task).toMatchObject({ seedIndex: 1 });
  });

  it("ignores actions that do not belong to the current screen", () => {
    const home = run();
    for (const action of [
      { type: "begin" },
      move("x"),
      { type: "undo" },
      { type: "reset" },
      { type: "hint", text: "x" },
      { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." },
      { type: "nextTask" },
      { type: "togglePause" },
      { type: "openOverlay", overlay: "pause" },
      { type: "replayStart" },
      { type: "replayTick" },
      { type: "shareCopied", copied: true },
      { type: "setDifficulty", difficulty: "hard" },
    ] as GameAction[]) {
      expect(gameReducer(home, action)).toBe(home);
    }
  });

  it("difficulty applies only to generated tasks, and only on the briefing", () => {
    const daily = run({ type: "startTask", task: DAILY });
    expect(gameReducer(daily, { type: "setDifficulty", difficulty: "hard" })).toBe(daily);
    const free = run({ type: "startTask", task: FREE }, { type: "setDifficulty", difficulty: "hard" });
    expect(free.screen.name === "briefing" && free.screen.task).toMatchObject({ difficulty: "hard" });
    expect(gameReducer(planning(FREE), { type: "setDifficulty", difficulty: "easy" }).screen.name).toBe("planning");
  });

  it("'Yeni Görev' exists only after a generated task", () => {
    const done = (task: Task) => gameReducer(planning(task), { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." });
    for (const task of [DAILY, { kind: "intro" } as Task, { kind: "campaign", levelId: "konak-1" } as Task]) {
      const s = done(task);
      expect(gameReducer(s, { type: "nextTask" })).toBe(s);
    }
  });
});

describe("web game reducer: completion", () => {
  it("completes once: a second finish (double tap, replayed event) is ignored", () => {
    const once = gameReducer(gameReducer(planning(), move("e1")), { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." });
    const twice = gameReducer(once, { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." });
    expect(twice).toBe(once);
    expect(once.completions).toBe(1);
    expect(once.screen.name === "results" && once.screen.completionId).toBe(1);
  });

  it("each completion gets a new id, so its side effects can run exactly once", () => {
    let s = gameReducer(planning(FREE), { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." });
    s = gameReducer(gameReducer(gameReducer(s, { type: "nextTask" }), { type: "begin" }), {
      type: "complete",
      outcome: OUTCOME,
    });
    expect(s.screen.name === "results" && s.screen.completionId).toBe(2);
  });

  it("the result screen freezes the attempt: no moves, undo or hints", () => {
    const results = gameReducer(gameReducer(planning(), move("e1")), { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." });
    for (const action of [move("e2"), { type: "undo" }, { type: "reset" }, { type: "hint", text: "x" }] as GameAction[]) {
      expect(gameReducer(results, action)).toBe(results);
    }
  });
});

describe("web game reducer: planning actions", () => {
  it("move clears the hint text and a pending reset confirmation", () => {
    const s = run(
      { type: "startTask", task: DAILY },
      { type: "begin" },
      move("a"),
      move("b"),
      { type: "reset" },
      { type: "hint", text: "İpucu 1" },
      move("c"),
    );
    expect(s.screen.name === "planning" && s.screen.attempt).toMatchObject({
      moves: [["a"], ["b"], ["c"]],
      hintsUsed: 1,
      hintText: null,
      confirmReset: false,
    });
    expect(s.announcement).toBe("c.");
  });

  it("undo removes the last move and is a no-op on an empty route", () => {
    const empty = planning();
    expect(gameReducer(empty, { type: "undo" })).toBe(empty);
    const s = run({ type: "startTask", task: DAILY }, { type: "begin" }, move("a"), move("b"), { type: "undo" });
    expect(s.screen.name === "planning" && s.screen.attempt.moves).toEqual([["a"]]);
  });

  it("reset asks for confirmation from two edges on, then clears", () => {
    const one = gameReducer(gameReducer(planning(), move("a")), { type: "reset" });
    expect(one.screen.name === "planning" && one.screen.attempt.moves).toEqual([]);
    const two = run({ type: "startTask", task: DAILY }, { type: "begin" }, move("a"), move("b"), { type: "reset" });
    expect(two.screen.name === "planning" && two.screen.attempt).toMatchObject({ confirmReset: true, moves: [["a"], ["b"]] });
    const cleared = gameReducer(two, { type: "reset" });
    expect(cleared.screen.name === "planning" && cleared.screen.attempt).toMatchObject({ confirmReset: false, moves: [] });
  });

  it("hints stop at three", () => {
    let s = planning();
    for (let i = 0; i < 3; i++) s = gameReducer(s, { type: "hint", text: `İpucu ${i + 1}` });
    expect(gameReducer(s, { type: "hint", text: "İpucu 4" })).toBe(s);
    expect(s.screen.name === "planning" && s.screen.attempt.hintsUsed).toBe(3);
  });

  it("pause toggles only during play and never stacks on another dialog", () => {
    const p = planning();
    const paused = gameReducer(p, { type: "togglePause" });
    expect(paused.overlay).toBe("pause");
    expect(gameReducer(paused, { type: "togglePause" }).overlay).toBe("none");
    const about = gameReducer(p, { type: "openOverlay", overlay: "about" });
    expect(gameReducer(about, { type: "togglePause" })).toBe(about);
  });
});

describe("web game reducer: results", () => {
  const results = run(
    { type: "startTask", task: DAILY },
    { type: "begin" },
    { type: "move", edgeIds: ["a", "b"], announcement: "" },
    move("c"),
    { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan." },
  );

  it("replay walks every edge once, then shows the whole route again", () => {
    let s = gameReducer(results, { type: "replayStart" });
    const steps: (number | null)[] = [];
    for (let i = 0; i < 5 && s.screen.name === "results" && s.screen.replayStep !== null; i++) {
      steps.push(s.screen.replayStep);
      s = gameReducer(s, { type: "replayTick" });
    }
    expect(steps).toEqual([0, 1, 2]);
    expect(s.screen.name === "results" && s.screen.replayStep).toBeNull();
  });

  it("share state belongs to the result screen", () => {
    const s = gameReducer(results, { type: "shareCopied", copied: true });
    expect(s.screen.name === "results" && s.screen.shareStatus).toBe("copied");
    expect(s.announcement).toBe("Sonuç panoya kopyalandı.");
    const failed = gameReducer(results, { type: "shareCopied", copied: false });
    expect(failed.screen.name === "results" && failed.screen.shareStatus).toBe("failed");
    expect(failed.announcement).toBe("Sonuç kopyalanamadı.");
  });

  it("setToday is a no-op for the same date", () => {
    const s = run();
    expect(gameReducer(s, { type: "setToday", dateKey: s.todayKey })).toBe(s);
    expect(gameReducer(s, { type: "setToday", dateKey: "2026-12-22" }).todayKey).toBe("2026-12-22");
  });
});

describe("web game reducer: live region (M14 phase 2)", () => {
  it("announces hints and the result, and clears when leaving play", () => {
    let s = gameReducer(planning(), { type: "hint", text: "İpucu 1: Buradan hedefe 1 aktarma daha gerekiyor." });
    expect(s.announcement).toBe("İpucu 1: Buradan hedefe 1 aktarma daha gerekiyor.");
    s = gameReducer(s, { type: "complete", outcome: OUTCOME, announcement: "Sonuç: 140 puan. Verimli (2/3)." });
    expect(s.announcement).toBe("Sonuç: 140 puan. Verimli (2/3).");
    expect(gameReducer(s, { type: "goHome" }).announcement).toBe("");
  });

  it("a fourth hint changes nothing, not even the announcement", () => {
    let s = planning();
    for (let i = 1; i <= 3; i++) s = gameReducer(s, { type: "hint", text: `İpucu ${i}` });
    expect(gameReducer(s, { type: "hint", text: "İpucu 4" }).announcement).toBe("İpucu 3");
  });
});
