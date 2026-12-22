# Vapur — soundtrack loop

An original instrumental loop for route planning: a calm ferry crossing of the Gulf of İzmir.

| | |
| --- | --- |
| Length | 120.000 s (5,292,000 samples at 44.1 kHz), loops seamlessly |
| Tempo and key | 85 BPM, D Dorian; 42 bars of 4/4 and one 2/4 breath bar (170 beats) |
| Instruments | Vibraphone (melody, motor tremolo), Rhodes, fingerpicked nylon-style guitar, upright-style bass, brushes, a faint analog pad, distant sea and tape hiss |
| Loudness | −15.4 LUFS integrated, loudness range 3.5 LU, peak −6 dBFS |

## Files

- `compose.py` — the score and the synthesizer that render the WAV master. The renders below are not committed (`.gitignore`); rebuild them with the commands at the end.
- The game plays `apps/web/public/audio/vapur.opus` (Opus 96 kb/s) and falls back to `vapur.m4a` (AAC 128 kb/s). Both decode to exactly 120.000 s, so they loop without a gap (D-024).
- For listening, a two-pass MP3 makes the loop seam audible. MP3 adds a short silence at the start and end of a file, so never loop an MP3 in the game.

## How it is made

Every note is written in `compose.py`, and every instrument is synthesized there: FM synthesis for the Rhodes, additive partials for the vibraphone, Karplus–Strong plucked strings for the guitar, filtered noise for brushes and sea. No samples, recordings or AI audio models are used, so the piece is original and its rights follow the repository.

The loop is rendered into a circular buffer: note tails and reverb that run past 120 s wrap onto the start, and continuous layers are filtered circularly, so the end flows into the start with no click or gap.

Form: A (theme), B (guitar enters, vibraphone answers), A′ (theme, new ending), C (one chord per bar, sparse), B′, then Bbmaj7♯11 – A7sus4 and the 2/4 breath back to Dm9. Dynamics stay level throughout: no build-ups or drops.

Re-render (numpy and scipy are fetched for the run only; they are not project dependencies):

```bash
uv run --with numpy --with scipy python -I design/audio/compose.py design/audio/vapur-loop.wav
ffmpeg -i design/audio/vapur-loop.wav -c:a libopus -b:a 96k apps/web/public/audio/vapur.opus
ffmpeg -i design/audio/vapur-loop.wav -c:a aac -b:a 128k -movflags +faststart apps/web/public/audio/vapur.m4a
ffmpeg -stream_loop 1 -i design/audio/vapur-loop.wav -c:a libmp3lame -b:a 192k design/audio/vapur-loop-x2-preview.mp3
```

The output is deterministic: the humanised timing and velocity use a fixed random seed.
