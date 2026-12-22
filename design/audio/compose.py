"""Vapur — an original 120 s loop for HATTI BUL: İzmir, composed and synthesized from scratch.

Everything is generated here: the notes are written below, and every instrument is synthesized
(no samples, no recordings, no AI audio model). The output loops seamlessly: the piece is
rendered into a circular buffer, so note tails and reverb past the end wrap onto the start.

Form: 85 BPM, D Dorian, 42 bars of 4/4 plus one 2/4 breath bar = 170 beats = exactly 120.000 s.

  A   (1-8)    vibraphone theme over Rhodes; brushes and bass throughout
  B   (9-16)   fingerpicked guitar enters; vibraphone answers
  A'  (17-24)  theme returns, ending varied; guitar on the off-beats
  C   (25-32)  one chord per bar, sparse vibraphone, guitar arpeggios
  B'  (33-40)  B with a new close
  end (41-43)  Bbmaj7#11, A7sus4 and the 2/4 breath back to Dm9

Run (numpy and scipy only for this run; not project dependencies):

  uv run --with numpy --with scipy python -I design/audio/compose.py design/audio/vapur-loop.wav
"""

import sys
import wave

import numpy as np
from scipy.signal import butter, lfilter, sosfilt

SR = 44_100
BPM = 85
BEAT = 60 / BPM
TOTAL_BEATS = 42 * 4 + 2
L = round(TOTAL_BEATS * BEAT * SR)  # 5_292_000 samples = 120.000 s
TAIL = 8 * SR
rng = np.random.default_rng(1885)  # deterministic humanising


def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def t_of(bar: int, beat: float) -> float:
    return (bar * 4 + beat) * BEAT


# --- Harmony: (bass midi, rootless voicing) per bar; bar 42 is the 2/4 breath -------------

CH = {
    "Dm9": (38, [53, 57, 60, 64]),
    "Bbmaj7#11": (34, [57, 62, 64, 69]),
    "F/C": (36, [52, 57, 60, 65]),
    "Em7": (40, [55, 59, 62, 67]),
    "A7sus4": (33, [55, 59, 62, 64]),
    "Gm9": (31, [58, 62, 65, 69]),
    "Am7": (33, [55, 60, 64, 67]),
    "Bbmaj9": (34, [57, 60, 62, 65]),
    "Csus2": (36, [55, 60, 62, 67]),
    "C6/9": (36, [55, 57, 62, 64]),
    "F6/9": (29, [55, 57, 60, 62]),
    "Fmaj7/A": (33, [52, 57, 60, 65]),
    "Asus4": (33, [57, 62, 64, 69]),
}
A = ["Dm9", "Dm9", "Bbmaj7#11", "Bbmaj7#11", "F/C", "F/C", "Em7", "A7sus4"]
B = ["Gm9", "Gm9", "Am7", "Am7", "Bbmaj9", "Bbmaj9", "Csus2", "C6/9"]
C = ["Dm9", "F6/9", "Gm9", "Bbmaj7#11", "Fmaj7/A", "Gm9", "Asus4", "A7sus4"]
BARS = A + B + A + C + B + ["Bbmaj7#11", "A7sus4", "A7sus4"]
SECTION = ["A"] * 8 + ["B"] * 8 + ["A2"] * 8 + ["C"] * 8 + ["B2"] * 8 + ["end"] * 3
assert len(BARS) == 43


def bar_beats(bar: int) -> int:
    return 2 if bar == 42 else 4


# --- Melody (vibraphone): bar -> [(beat, midi, beats)] ------------------------------------

THEME_A = {
    0: [(1.5, 69, 1), (2.5, 72, 0.5), (3, 74, 2)],
    1: [(2.5, 76, 0.5), (3, 74, 1)],
    2: [(0, 77, 1.5), (1.5, 76, 0.5), (2, 74, 0.5), (2.5, 72, 1.5)],
    3: [(0, 69, 2)],
    4: [(0.5, 72, 0.5), (1, 74, 0.5), (1.5, 77, 1.5), (3, 76, 1)],
    5: [(0, 72, 2), (2.5, 69, 1.5)],
    6: [(0, 71, 1), (1, 74, 1), (2, 76, 2)],
    7: [(0, 74, 1.5), (3.5, 76, 0.5)],
}
THEME_B = {
    0: [(0, 77, 1), (1, 74, 1), (2, 70, 2)],
    1: [(0.5, 69, 0.5), (1, 70, 0.5), (1.5, 74, 2.5)],
    2: [(0, 76, 1.5), (1.5, 72, 0.5), (2, 69, 2)],
    3: [(0.5, 67, 1), (1.5, 69, 0.5), (2, 72, 2)],
    4: [(0, 74, 1), (1, 77, 1), (2, 81, 1.5), (3.5, 79, 0.5)],
    5: [(0, 77, 3)],
    6: [(0, 79, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1)],
    7: [(0, 74, 2), (3.5, 69, 0.5)],
}
VARIED_A_END = {
    4: [(0.5, 72, 0.5), (1, 74, 0.5), (1.5, 77, 1), (2.5, 81, 1.5)],
    5: [(0, 79, 1), (1, 77, 1), (2, 76, 2)],
    6: [(0, 74, 1), (1, 71, 1), (2, 76, 1), (3, 74, 1)],
    7: [(0, 74, 2), (2, 76, 2)],
}
SECTION_C = {
    0: [(2, 81, 1), (3, 79, 1)],
    1: [(0, 77, 2)],
    2: [(2, 70, 0.5), (2.5, 74, 0.5), (3, 77, 1)],
    3: [(0, 76, 2), (2, 74, 2)],
    4: [(0, 72, 1.5), (1.5, 69, 2.5)],
    5: [(2.5, 67, 0.5), (3, 69, 1)],
    6: [(0, 74, 2), (2, 76, 2)],
    7: [],
}
B2_END = {6: [(0, 79, 1.5), (1.5, 77, 0.5), (2, 76, 1), (3, 74, 1)], 7: [(0, 72, 2), (2, 74, 2)]}
ENDING = {0: [(0, 77, 1), (1, 76, 1), (2, 74, 2)], 1: [(0, 72, 2), (2, 69, 2)], 2: []}


def melody():
    out = []
    for start, phrase in [(0, THEME_A), (8, THEME_B), (16, {**THEME_A, **VARIED_A_END}), (24, SECTION_C),
                          (32, {**THEME_B, **B2_END}), (40, ENDING)]:
        for bar, notes in phrase.items():
            for beat, midi, dur in notes:
                out.append((t_of(start + bar, beat), midi, dur * BEAT))
    return out


# --- Instruments ---------------------------------------------------------------------------

def env_ad(n: int, attack: float, tau: float, release_at: float, release: float) -> np.ndarray:
    t = np.arange(n) / SR
    e = np.minimum(t / attack, 1.0) * np.exp(-t / tau)
    rel = np.clip(1 - (t - release_at) / release, 0, 1)
    return e * np.where(t < release_at, 1.0, rel)


def rhodes(f: float, dur: float, vel: float) -> np.ndarray:
    n = int((dur + 1.2) * SR)
    t = np.arange(n) / SR
    index = 1.6 * vel * np.exp(-t / 0.22) + 0.35
    tone = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = 0.06 * vel * np.sin(2 * np.pi * f * 7.02 * t) * np.exp(-t / 0.05)
    tau = 1.9 * (220 / f) ** 0.35
    return (tone + tine) * env_ad(n, 0.003, tau, dur, 0.25) * vel


def vibraphone(f: float, dur: float, vel: float) -> np.ndarray:
    n = int((dur + 2.0) * SR)
    t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * f * t)
            + 0.22 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t / 0.5)
            + 0.07 * np.sin(2 * np.pi * f * 9.85 * t) * np.exp(-t / 0.12))
    strike = 0.15 * rng.standard_normal(n) * np.exp(-t / 0.004)
    return (tone + strike) * env_ad(n, 0.002, 2.8, dur + 0.3, 0.6) * vel


def guitar(f: float, dur: float, vel: float) -> np.ndarray:
    n = int((dur + 1.6) * SR)
    period = SR / f
    d = int(period)
    burst = rng.uniform(-1, 1, d)
    burst = lfilter([0.5, 0.5], [1], lfilter([0.5, 0.5], [1], burst))  # soft fingertip
    x = np.zeros(n)
    x[:d] = burst
    rho = 0.9965
    a = np.zeros(d + 2)
    a[0], a[d], a[d + 1] = 1.0, -rho / 2, -rho / 2
    y = lfilter([1.0], a, x)
    return y * env_ad(n, 0.001, 9.0, dur + 0.5, 0.4) * vel


def bass(f: float, dur: float, vel: float) -> np.ndarray:
    n = int((dur + 0.6) * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * f * t) + 0.28 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
    thump = 0.25 * lfilter(*butter(2, 250 / (SR / 2)), rng.standard_normal(n)) * np.exp(-t / 0.02)
    return (tone + thump) * env_ad(n, 0.006, 0.75, dur, 0.18) * vel


SOS_BRUSH = butter(2, [1800 / (SR / 2), 7500 / (SR / 2)], btype="band", output="sos")


def brush_sweep(dur: float, vel: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    shape = np.sin(np.pi * t / dur) ** 1.5
    return sosfilt(SOS_BRUSH, rng.standard_normal(n)) * shape * vel


def brush_tap(vel: float) -> np.ndarray:
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    return sosfilt(SOS_BRUSH, rng.standard_normal(n)) * (np.exp(-t / 0.045) + 0.2 * np.exp(-t / 0.15)) * vel


def kick(vel: float) -> np.ndarray:
    n = int(0.4 * SR)
    t = np.arange(n) / SR
    f = 48 + 40 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18) * vel


# --- Circular placement --------------------------------------------------------------------

class Bus:
    def __init__(self, pan: float):
        self.buf = np.zeros(L + TAIL)
        self.pan = pan

    def add(self, t: float, sig: np.ndarray, humanize: float = 0.006) -> None:
        start = (round((t + rng.uniform(-humanize, humanize)) * SR)) % L
        sig = sig[: L + TAIL - start]
        self.buf[start:start + len(sig)] += sig

    def loop(self) -> np.ndarray:
        out = self.buf[:L].copy()
        out[:TAIL] += self.buf[L:]
        return out


def circular_filter(x: np.ndarray, sos) -> np.ndarray:
    """Filter a loop so it stays seamless: run it twice and keep the second pass."""
    return sosfilt(sos, np.concatenate([x, x]))[L:]


def humanv(v: float) -> float:
    return v * rng.uniform(0.88, 1.08)


def compose() -> tuple[np.ndarray, np.ndarray]:
    vib, rho, gtr, bas, drm, pad = Bus(-0.2), Bus(0.3), Bus(-0.45), Bus(0.0), Bus(0.05), Bus(0.0)

    for t, midi, dur in melody():
        vib.add(t, vibraphone(hz(midi), dur, humanv(0.30)))

    for bar, name in enumerate(BARS):
        root, voicing = CH[name]
        sec = SECTION[bar]
        nb = bar_beats(bar)
        bar_len = nb * BEAT

        # Rhodes: soft chord on 1, a lighter re-strike on the and of 2 in A sections.
        rh_vel = 0.13 if sec in ("A", "A2", "end") else 0.10
        for v in voicing:
            rho.add(t_of(bar, 0) + 0.008 * voicing.index(v), rhodes(hz(v), bar_len * 0.9, humanv(rh_vel)))
        if sec in ("A", "A2") and nb == 4 and bar % 2 == 0:
            for v in voicing[1:]:
                rho.add(t_of(bar, 1.5), rhodes(hz(v), BEAT * 1.4, humanv(rh_vel * 0.6)))

        # Bass: root on 1, fifth or octave on the and of 3, a passing note into the next bar.
        bas.add(t_of(bar, 0), bass(hz(root), BEAT * 1.4, humanv(0.22)))
        if nb == 4:
            second = root + (7 if bar % 2 == 0 else 12)
            bas.add(t_of(bar, 2.5), bass(hz(second), BEAT * 1.0, humanv(0.16)))
            nxt = CH[BARS[(bar + 1) % len(BARS)]][0]
            if nxt != root and bar % 4 == 3:
                bas.add(t_of(bar, 3.5), bass(hz(nxt + (1 if nxt < root else -1)), BEAT * 0.45, humanv(0.11)))

        # Guitar: fingerpicked eighths in B, C and B'; off-beat pairs in A'.
        tones = sorted([root + 12, root + 19] + voicing[1:3])
        if sec in ("B", "C", "B2", "end"):
            order = [0, 2, 1, 3, 2, 1, 3, 2] if bar % 2 == 0 else [0, 3, 2, 1, 3, 2, 1, 2]
            for i in range(nb * 2):
                g = tones[order[i]] + 12
                gtr.add(t_of(bar, i * 0.5), guitar(hz(g), BEAT * 0.9, humanv(0.16 if i % 2 else 0.2)), 0.009)
        elif sec == "A2":
            for beat in (1.5, 3.5):
                for k, g in enumerate(tones[2:]):
                    gtr.add(t_of(bar, beat) + 0.012 * k, guitar(hz(g + 12), BEAT * 0.8, humanv(0.13)), 0.009)

        # Brushes: a sweep under each pair of beats, taps on 2 and 4, a soft kick on 1 (and 3 in B/C).
        for beat in range(0, nb, 2):
            drm.add(t_of(bar, beat), brush_sweep(2 * BEAT, humanv(0.042)), 0.0)
        for beat in range(1, nb, 2):
            drm.add(t_of(bar, beat), brush_tap(humanv(0.10)), 0.004)
        if rng.uniform() < 0.5 and nb == 4:
            drm.add(t_of(bar, 2.75), brush_tap(humanv(0.035)), 0.004)
        drm.add(t_of(bar, 0), kick(humanv(0.12)), 0.002)
        if sec in ("B", "C", "B2") and nb == 4:
            drm.add(t_of(bar, 2.5), kick(humanv(0.07)), 0.002)

        # Analog pad: two detuned saws per voicing note, slow swell, very low.
        n = int((bar_len + 1.5) * SR)
        tt = np.arange(n) / SR
        swell = np.minimum(tt / 0.9, 1) * np.clip(1 - (tt - bar_len) / 1.5, 0, 1)
        saw = np.zeros(n)
        for v in voicing:
            for cents in (-7, 6):
                f = hz(v) * 2 ** (cents / 1200)
                saw += 2 * ((tt * f + rng.uniform()) % 1) - 1
        pad.add(t_of(bar, 0), saw * swell * 0.012, 0.0)

    # Bus processing.
    lp = lambda fc: butter(2, fc / (SR / 2), output="sos")
    hp = lambda fc: butter(2, fc / (SR / 2), btype="high", output="sos")
    vib_l = vib.loop()
    t = np.arange(L) / SR
    tremolo = 1 - 0.22 * (0.5 + 0.5 * np.sin(2 * np.pi * (612 / 120) * t))  # motor, 612 cycles per loop
    vib_l *= tremolo
    rho_l = circular_filter(rho.loop(), lp(3800))
    gtr_l = circular_filter(circular_filter(gtr.loop(), hp(110)), lp(5200))
    bas_l = circular_filter(bas.loop(), lp(900))
    drm_l = drm.loop()
    pad_l = circular_filter(circular_filter(pad.loop(), lp(1100)), hp(140))

    # Sea and tape: continuous noise shaped in the frequency domain, so it is circular too.
    def shaped_noise(lo: float, hi: float) -> np.ndarray:
        spec = np.fft.rfft(rng.standard_normal(L))
        freqs = np.fft.rfftfreq(L, 1 / SR)
        mask = (freqs > lo) & (freqs < hi)
        spec *= mask / np.sqrt(np.maximum(freqs, 1))
        x = np.fft.irfft(spec, L)
        return x / np.max(np.abs(x))

    sea = shaped_noise(150, 1100) * (0.55 + 0.45 * np.sin(2 * np.pi * 13 * t / 120 - 1.2) ** 2) * 0.010
    hiss = shaped_noise(3000, 14000) * 0.0025

    # Rhodes stereo tremolo: a slow, gentle autopan (306 cycles per loop).
    rho_pan = 0.3 + 0.18 * np.sin(2 * np.pi * (306 / 120) * t)

    def place(x: np.ndarray, pan) -> tuple[np.ndarray, np.ndarray]:
        angle = (np.asarray(pan) + 1) * np.pi / 4
        return x * np.cos(angle), x * np.sin(angle)

    parts = [place(vib_l, vib.pan), place(rho_l, rho_pan), place(gtr_l, gtr.pan), place(bas_l, 0.0),
             place(drm_l, drm.pan), place(pad_l, 0.0)]
    dry_l = sum(p[0] for p in parts)
    dry_r = sum(p[1] for p in parts)

    # Reverb: a 2.6 s synthetic room, convolved circularly. Bass and kick send less.
    send_l = dry_l - 0.7 * parts[3][0] - 0.5 * parts[4][0]
    send_r = dry_r - 0.7 * parts[3][1] - 0.5 * parts[4][1]
    n_ir = int(2.6 * SR)
    ti = np.arange(n_ir) / SR

    def ir() -> np.ndarray:
        h = rng.standard_normal(n_ir) * np.exp(-ti / 0.55)
        h = sosfilt(lp(6000), h)
        h[: int(0.018 * SR)] = 0
        return h / np.sqrt(np.sum(h ** 2))

    def circ_conv(x: np.ndarray, h: np.ndarray) -> np.ndarray:
        hp_ = np.zeros(L)
        hp_[: len(h)] = h
        return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(hp_), L)

    wet_l = circ_conv(send_l, ir())
    wet_r = circ_conv(send_r, ir())
    left = dry_l + 0.28 * wet_l + sea + hiss
    right = dry_r + 0.28 * wet_r + np.roll(sea, SR // 3) + np.roll(hiss, 977)

    # Master: low cut, warm soft saturation, gentle top roll-off.
    left = circular_filter(circular_filter(left, hp(45)), lp(15000))
    right = circular_filter(circular_filter(right, hp(45)), lp(15000))
    peak = max(np.max(np.abs(left)), np.max(np.abs(right)))
    left, right = np.tanh(1.3 * left / peak) / np.tanh(1.3), np.tanh(1.3 * right / peak) / np.tanh(1.3)
    return left, right


def write_wav(path: str, left: np.ndarray, right: np.ndarray, peak_db: float = -6.0) -> None:
    """Peak at -6 dBFS puts the mix near -16 LUFS: background level, headroom for the game."""
    scale = 10 ** (peak_db / 20) / max(np.max(np.abs(left)), np.max(np.abs(right)))
    data = np.stack([left, right], axis=1) * scale
    pcm = np.clip(np.round(data * 32767), -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    l, r = compose()
    write_wav(sys.argv[1], l, r)
    print(f"{L} samples, {L / SR:.3f} s")
