import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A minimal AudioContext: records state changes and the oscillators effects create. */
class FakeContext {
  static last: FakeContext | null = null;
  state: "running" | "suspended" = "running";
  currentTime = 0;
  destination = {};
  oscillators = 0;
  constructor() {
    FakeContext.last = this;
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
  createOscillator() {
    this.oscillators += 1;
    return { type: "", frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} };
  }
  createGain() {
    const param = { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} };
    return { gain: param, connect() {} };
  }
}

describe("sound engine and page visibility", () => {
  let now = 0;
  beforeEach(() => {
    vi.stubGlobal("window", { AudioContext: FakeContext });
    vi.spyOn(performance, "now").mockImplementation(() => (now += 1000));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("a background replay tick neither plays nor resumes the suspended context", async () => {
    const { soundEngine } = await import("../apps/web/src/audio/soundEngine.js");
    soundEngine.playStep();
    const ctx = FakeContext.last!;
    const played = ctx.oscillators;
    expect(played).toBeGreaterThan(0);

    soundEngine.setPageVisible(false);
    expect(ctx.state).toBe("suspended");
    soundEngine.playStep(); // what useReplayTimer does while the tab is hidden
    soundEngine.playTransfer();
    expect(ctx.state).toBe("suspended");
    expect(ctx.oscillators).toBe(played);

    soundEngine.setPageVisible(true);
    expect(ctx.state).toBe("running");
    soundEngine.playStep();
    expect(ctx.oscillators).toBeGreaterThan(played);
  });
});
