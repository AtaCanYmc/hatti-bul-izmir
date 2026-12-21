/**
 * Lightweight Web Audio API tactile sound synthesizer for KÖRFEZ.
 * Zero external audio assets; respects mute state and browser autoplay policies.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastPlayedAt = 0;
  private unavailable = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private canPlay(minGapMs = 55): boolean {
    const now = performance.now();
    if (now - this.lastPlayedAt < minGapMs) return false;
    this.lastPlayedAt = now;
    return true;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") {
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
