# AI Playtest Report — 2026-12-22

> **AI agent playtest. No human players took part.** Ten AI agents each played the live game in their own browser. Measured facts come from browser driver output; scores and opinions are AI judgments and are labelled as such. This report does not replace the [human beta protocol](../BETA_TESTING_PROTOCOL.md).

- **Target:** <https://atacanymc.com.tr/hatti-bul-izmir/> (live GitHub Pages build, M13, dataset `2026.12.21-izmir-m5`)
- **Raw data:** [AI_PLAYTEST_RESULTS.json](AI_PLAYTEST_RESULTS.json) (every agent's sessions, bugs, observations, scores)
- **Evidence:** [evidence/](evidence/) (18 curated screenshots of 236 captured)
- **Follow-up plan:** [M14_ROADMAP.md](M14_ROADMAP.md)

## Method

Each agent ran its own headless Playwright browser context (separate profile, storage and process) through a small local HTTP step driver. Agents knew the game only from what the UI showed: no source code, solver, README, docs, app state or network bundles. The adversarial agent tampered with storage and inputs as an attack, not to read answers. Each agent had a budget of about 45 driver steps.

| Persona | Browser | Device / viewport | Sessions completed |
| :--- | :--- | :--- | ---: |
| First-time player | Chromium | Desktop 1440×900 | 6/6 |
| Casual gamer | Firefox | Desktop 1440×900 | 5/5 |
| Hardcore puzzle gamer | Chromium | Desktop 1440×900 | 8/9 |
| İzmir local | WebKit | Desktop 1440×900 | 7/7 |
| Tourist | Chromium | Pixel 7 emulation, 412×839 | 2/2 |
| Mobile gamer | WebKit | iPhone 13 emulation (touch), portrait and 844×390 landscape | 6/7 |
| UI/UX expert | Chromium | 1440×900, plus 1920×1080, 1024×768, 768×1024 | 2/4 |
| Game designer | Firefox | Desktop 1440×900 | 8/8 |
| Accessibility tester | Chromium | 1440×900 keyboard-only; 720×450 (~200% zoom); reduced motion | 3/3 |
| Adversarial tester | Chromium | Mobile 412×839, 320×480 | 7/9 |

Unfinished sessions were left open on purpose (reload, mode-switch and layout tests), except one hardcore replay of Konak 6.

## Measured results

| Measure | Result |
| :--- | :--- |
| Sessions | 54 completed of 60 attempted |
| By mode | Intro 8/8 · Daily 9/10 · Campaign 25/27 (Konak 1–6 only) · Free Journey 9/11 · Disruption 3/4 |
| Uncaught page errors | 0 |
| Console errors | 0 |
| Horizontal overflow | None at 1920×1080, 1024×768, 768×1024 |
| Corrupted localStorage | Fell back to a clean profile every time; a `__proto__` payload polluted nothing |
| Reload after finished tasks | Progress kept |
| Reduced motion | Respected |
| Offline after load | Play continued; reload fails (no service worker) |
| Decision density (designer) | 4 of 8 sessions had zero real choices; Konak 4: 4 choices in 4 moves, disruption 6 in 8, free 8 in 9 |
| Hints used | 19 in total across 60 sessions |

## AI scores (subjective)

Each agent scored 0–100. A score was left empty when the agent could not test that area.

| Dimension | n | Mean | Range |
| :--- | ---: | ---: | :--- |
| Fun | 10 | 58 | 55–68 |
| UI/UX | 10 | 68 | 60–72 |
| Learnability | 10 | 70 | 50–75 |
| Strategic depth | 10 | 48 | 40–62 |
| Visual identity | 10 | 79 | 70–86 |
| Replayability | 10 | 56 | 45–66 |
| Mobile UX | 3 | 59 | 55–64 |
| Audio/motion | 1 | 65 | — |
| Accessibility | 3 | 64 | 60–66 |
| Stability | 10 | 89 | 85–92 |

Strongest: stability and visual identity. Weakest: strategic depth and replayability, both driven by early tasks with no real choice (F02).

## Findings

Deduplicated from 71 agent bug reports into 27 findings. Ranked by severity, then by how many personas hit it, then by lower effort. **Freq** = personas that reported it. **Effort**: S ≤ 1 day, M ≤ 1 week, L needs design or a decision. Full repro steps and evidence for every finding are in the JSON.

### High

| ID | Finding | Freq | Effort |
| :--- | :--- | ---: | :---: |
| F01 | Mastery tier looks arbitrary: the rule is never shown | 7 | S |
| F07 | On phones, map overlays hide stops and labels; labels clipped or left over from the last task | 6 | M |
| F02 | Daily 2026-12-22 and campaign Konak 1–3 have exactly one option; subtitles promise transfer lessons | 6 | L |
| F05 | Hint limit not enforced after 3/3; hint usable after arrival | 2 | S |
| F03 | Journal and achievements ignore intro, free and disruption completions | 2 | M |
| F06 | İZBAN ride times implausible; Alsancak drawn on the main line | 2 | M |
| F04 | Pause dialog does not take or trap focus; Escape does not close it | 1 | S |

**F01 — Mastery looks arbitrary.** The intro route at ~24 dk vs a best of ~17 dk (Süre +0) got USTALIK 3/3; the optimal daily with one hint got VERİMLİ 2/3 ([intro](evidence/UX-06-intro-result.jpg), [daily](evidence/A11Y-14-daily-result-720.jpg)). *Triage:* this matches the documented rules. Mastery is Pareto on time × transfers, so a slower 0-transfer route is non-dominated, and any hint caps mastery at 2/3. The defect is that the result screen never says so. *Fix:* one reason line under the badge.

**F07 — Mobile map overlays.** On iPhone 13 the mode legend (y 8–92) covers about a third of the 279 px map. Option and destination labels sit under it, under "Ses Açık" and under the zoom control. Edge labels are cut ("ettin Altay"), and the daily's "Üçkuyular İskele" label stays on the next map. At 320×480 the legend covers ~60% ([disruption](evidence/mobile-11-disr-start.jpg), [free](evidence/mobile-22-free.jpg), [320 px](evidence/ADV-19-320kesinti.jpg), [1024 px overlaps](evidence/UX-18-plan-1024x768.jpg)).

**F02 — No real choice early.** Konak 2 is described as "Kısa aktarma denemesi" and Konak 3 as "Aktarma sınırına dikkat", but each is one forced bus ride ([Konak 2](evidence/first-14-c2-play.jpg)). The difficulty then jumps from Kolay ×3 to Zor. *Triage:* known follow-up in D-016. Fixing it changes daily puzzles and pinned campaign fingerprints, so it needs a decision.

**F05 — Hint limit.** After 3/3, İpucu stays enabled and names the next stop at every position, walking the player to the goal ([evidence](evidence/ADV-15-offlineHintSpam.jpg)). After arrival it can still be pressed, and mastery drops.

**F03 — Journal.** A fresh profile that completed the intro and one free task showed Görev 0, Durak 0, 0/12 badges and "İlk Yolculuk" Kilitli ([evidence](evidence/UX-14-journal.jpg)). After 8 sessions the designer saw "Görev 5" and "Vapur 0" despite a ferry ride, and "Kesinti Çözücü" stayed locked after a disruption win ([evidence](evidence/designer-30-journal.jpg)). *Triage:* check whether only campaign and daily are meant to count; even then the journal must say so.

**F06 — İZBAN data.** The UI shows "İ Aliağa · 19 durak ~7 dk" and "İ Selçuk · 18 durak ~12 dk", next to "Alsancak Gar · 2 durak ~9 dk" by tram ([evidence](evidence/hardcore-12-l5-aliaga.jpg), [evidence](evidence/izmir-22-camp5.jpg)). The drawn order is Kemer–Hilal–Alsancak–Halkapınar, while Alsancak is a spur off Halkapınar ([evidence](evidence/izmir-24-camp5-alsancak.jpg)). This skews best routes: in Konak 4 a 2-transfer ~16 dk route beats the direct metro at ~18 dk. *Triage:* observed from UI text by two personas; confirm against the source snapshot before changing data.

**F04 — Pause dialog.** Escape opens "Duraklatıldı" (aria-modal), but focus stays on `body`. Tab walks the panel behind it, a second Escape does nothing, and Enter on a background option still advances the route ([evidence](evidence/A11Y-22-pause.jpg)). The "Hakkında ve Veri" dialog passes the same checks, so this is one dialog's gap.

### Medium

| ID | Finding | Freq | Effort |
| :--- | :--- | ---: | :---: |
| F10 | Screen-reader gaps: focus drops to `body` on view change; result and hints not announced; option names omit the line; diamonds colour-only; no `aria-pressed` | 4 | M |
| F08 | Result copy contradicts the numbers on rounding ties ("~27 dakikalık daha hızlı bir yol da var" when both show ~27 dk) | 3 | S |
| F13 | Hint wording: hint 3 names a stop shared by two rows; hint 2 points to the transfer you're standing at; stale "no path" hint after undo | 3 | S |
| F16 | Campaign titles vs geography ("Körfez Kıyısı" is a bus loop in Buca; a Konak level in Gaziemir) | 3 | S |
| F11 | Back button leaves the game; route in progress lost on reload | 3 | M |
| F09 | Transfer counts disagree: an "A Konak aktarma" row, then "0 aktarma" on the result ([evidence](evidence/first-20-c4-s1.jpg)) | 2 | S |
| F14 | Map labels not clickable; taps 16 px off a stop centre ignored | 2 | S |
| F12 | Triple-tap on "Rotayı bitir" skipped the result screen (1 of 3 tries, unconfirmed) ([evidence](evidence/ADV-06-finish.jpg)) | 1 | S |
| F15 | "Orta" once produced "Zorluk: Kolay" (single occurrence, unconfirmed) | 1 | S |

Evidence for F08: [free task 4](evidence/CASUAL-16-free4-result.jpg), [Konak 6](evidence/hardcore-18-l6-result.jpg).

### Low

| ID | Finding | Freq |
| :--- | :--- | ---: |
| F19 | "Rotayı bitir" below the fold at 768×1024; the result opens scrolled to the bottom at 720×450 and on phones | 3 |
| F24 | Locked campaign stages ~1.4:1 contrast; campaign tabs ignore arrow keys; "≡" button name mismatch | 3 |
| F18 | Small targets: zoom 29×29, "Kapat" 53×24, footer links 28 px | 2 |
| F20 | No English option; MapLibre controls say "Zoom in/out" | 2 |
| F21 | Refused input (closed stop, out-of-range digit) gives no visible feedback | 2 |
| F22 | Share gives no "copied" feedback; the text has no game link | 2 |
| F27 | Scores span only 120–150 and undo is free, so trial and error scores the same as planning (design proposal) | 2 |
| F17 | Touch devices are told to press 1–9 | 1 |
| F23 | Stale "X durağına geçildi." on the main menu | 1 |
| F25 | Ferry 17 vs 15 dk by direction; no ESHOT line numbers; no per-source retrieval date | 1 |
| F26 | Clock rollback replays past dailies; offline reload fails (by design for a backend-free game) | 1 |

## What worked (measured)

- 0 uncaught errors and 0 console errors across all agents, under storage corruption, offline mode, clock jumps and input spam.
- The intro made the goal clear: the first-time agent understood "İzmir transit route puzzle" within 60 seconds and clicked "İlk kez mi oynuyorsun?" first.
- Keyboard play works end to end: visible 3 px focus outline, digits pick options, a polite live region announces each move and undo.
- A local recognised the metro stop counts (including the Narlıdere/DEÜ extension), tram stops and the Konak–Karşıyaka ferry. A disruption closure blocked the natural route as intended.
- "Hakkında ve Veri" shows the non-affiliation notice and 6 sources with licences.

## Opinions (AI judgment)

- Real time-versus-transfer trade-offs start at Konak 4. Before that the game feels like a tutorial with no lesson (hardcore, designer).
- The KÖRFEZ look reads as polished and specific to İzmir; visual identity had the highest score (79).
- Results feel flat because almost everything scores 120–150 and the reasons for mastery are hidden (casual, designer).
- "Seferberlik" sounds military to a local.
- A non-Turkish player can guess M, T and V from colour and letter. İ for İZBAN reads like "info", and the A badge means nothing without Turkish.

## Limitations

- Headless browsers: audio could not be heard; only the sound toggle was checked.
- No real screen reader and no axe scan. Accessibility was judged from the accessibility tree and keyboard behaviour.
- Mobile was device emulation (Pixel 7, iPhone 13): no real devices and no pinch-zoom.
- Only the 2026-12-22 daily existed during the run. Campaign play reached Konak 1–6; later chapters were not tested.
- Wall times are automation times, not human thinking time, so no completion-time conclusions are drawn.
- Personas are AI simulations. The "tourist" still parsed Turkish. These results do not stand in for human feedback.
