/** The soundtrack: "Vapur", a 120 s loop (design/audio). Opus first, AAC for browsers without Ogg Opus. */
const MUSIC_SOURCES = ["audio/vapur.opus", "audio/vapur.m4a"] as const;
const MUSIC_LOOP_SECONDS = 120;
/** Music sits under the effects: their peaks are about 0.08, the music master peaks at -6 dBFS. */
const MUSIC_LEVEL = 0.32;
const MUSIC_FADE_SECONDS = 1.5;

/**
 * Lightweight Web Audio API sound for the game: synthesized tactile effects and the looping
 * soundtrack. Respects the mute toggle and browser autoplay policies; any audio failure is silent.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastPlayedAt = 0;
  private unavailable = false;
  private music: { gain: GainNode; source: AudioBufferSourceNode } | null = null;
  private musicLoading = false;
  private musicFailed = false;
  /** False while the tab is hidden: nothing may resume the context then (background timers). */
  private pageVisible = true;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.fadeMusic(0);
    else if (this.music) this.fadeMusic(MUSIC_LEVEL);
  }

  /**
   * Starts the soundtrack once, after a user gesture (autoplay policy) and only while sound is on:
   * nothing is downloaded for a muted player. The decoded buffer loops sample-exact, so the
   * 120 s piece has no gap at the seam.
   */
  public startMusic(baseUrl: string): void {
    if (this.music || this.musicLoading || this.musicFailed) {
      if (this.music && !this.muted) this.fadeMusic(MUSIC_LEVEL);
      return;
    }
    const ctx = this.getContext();
    if (!ctx) return;
    this.musicLoading = true;
    void this.loadMusic(ctx, baseUrl).then(
      (buffer) => {
        this.musicLoading = false;
        if (!buffer) {
          this.musicFailed = true;
          return;
        }
        try {
          const gain = ctx.createGain();
          gain.gain.value = 0.0001;
          gain.connect(ctx.destination);
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.loopStart = 0;
          source.loopEnd = Math.min(MUSIC_LOOP_SECONDS, buffer.duration);
          source.connect(gain);
          source.start();
          this.music = { gain, source };
          if (!this.muted) this.fadeMusic(MUSIC_LEVEL);
        } catch {
          this.musicFailed = true;
        }
      },
      () => {
        this.musicLoading = false;
        this.musicFailed = true;
      },
    );
  }

  /** Pauses everything while the page is hidden and picks up where it was when it returns. */
  public setPageVisible(visible: boolean): void {
    this.pageVisible = visible;
    if (!this.ctx) return;
    (visible ? this.ctx.resume() : this.ctx.suspend()).catch(() => undefined);
  }

  private async loadMusic(ctx: AudioContext, baseUrl: string): Promise<AudioBuffer | null> {
    for (const path of MUSIC_SOURCES) {
      try {
        const response = await fetch(`${baseUrl}${path}`);
        if (!response.ok) continue;
        return await ctx.decodeAudioData(await response.arrayBuffer());
      } catch {
        // This browser cannot decode the format (or the request failed): try the next one.
      }
    }
    return null;
  }

  private fadeMusic(level: number): void {
    if (!this.music || !this.ctx) return;
    try {
      const g = this.music.gain.gain;
      const now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(g.value, 0.0001), now);
      g.exponentialRampToValueAtTime(Math.max(level, 0.0001), now + MUSIC_FADE_SECONDS);
    } catch {
      // A closed AudioContext must never break gameplay.
    }
  }

  private canPlay(minGapMs = 55): boolean {
    const now = performance.now();
    if (now - this.lastPlayedAt < minGapMs) return false;
    this.lastPlayedAt = now;
    return true;
  }

  private getContext(): AudioContext | null {
    // A hidden page plays nothing: a replay tick in a background tab must not resume the
    // suspended context and with it the soundtrack.
    if (this.muted || !this.pageVisible || typeof window === "undefined") {
      return null;
    }
    if (this.unavailable) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        // Autoplay policy may reject until a user gesture; sound is optional.
        this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      // Constructor can throw (hardware limit, sandboxed iframe): play silently.
      this.unavailable = true;
      this.ctx = null;
      return null;
    }
  }

  private tone(freq: number, durationMs: number, type: OscillatorType, gainPeak: number, delayMs = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delayMs / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationMs / 1000 + 0.02);
    } catch {
      // A closed or interrupted AudioContext must never break gameplay.
    }
  }

  public playStep(): void {
    if (!this.canPlay(50)) return;
    this.tone(440, 75, "triangle", 0.08);
    this.tone(660, 60, "sine", 0.05, 35);
  }

  public playTransfer(): void {
    if (!this.canPlay(70)) return;
    this.tone(523.25, 90, "triangle", 0.08);
    this.tone(783.99, 110, "triangle", 0.07, 70);
  }

  public playUndo(): void {
    if (!this.canPlay(50)) return;
    this.tone(360, 70, "triangle", 0.06);
    this.tone(260, 80, "sine", 0.05, 40);
  }

  public playInvalid(): void {
    if (!this.canPlay(120)) return;
    this.tone(170, 120, "sawtooth", 0.05);
  }

  public playHint(): void {
    if (!this.canPlay(100)) return;
    this.tone(587.33, 85, "sine", 0.06, 0);
    this.tone(880, 110, "sine", 0.05, 65);
  }

  public playMastery(): void {
    if (!this.canPlay(200)) return;
    this.tone(523.25, 140, "triangle", 0.08, 0);
    this.tone(659.25, 140, "triangle", 0.08, 80);
    this.tone(783.99, 160, "triangle", 0.09, 160);
    this.tone(1046.5, 280, "sine", 0.08, 240);
    this.tone(1318.5, 320, "sine", 0.05, 320);
  }

  public playComplete(): void {
    if (!this.canPlay(150)) return;
    this.tone(523.25, 130, "triangle", 0.08, 0);
    this.tone(659.25, 130, "triangle", 0.08, 90);
    this.tone(783.99, 180, "triangle", 0.09, 180);
    this.tone(1046.5, 240, "sine", 0.07, 280);
  }
}

export const soundEngine = new SoundEngine();
