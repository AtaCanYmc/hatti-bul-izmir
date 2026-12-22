# M14 Roadmap — Playtest Fixes (proposal)

Source: [AI Playtest Report 2026-12-22](AI_PLAYTEST_REPORT.md). Finding IDs (F01…) refer to that report and to [AI_PLAYTEST_RESULTS.json](AI_PLAYTEST_RESULTS.json).

**Status:** Phases 1–5 are implemented and merged; Phase 6 is implemented and in review (D-020). F27 is implemented as scoring 2.0.0 and in review (D-021). The live checklist is in [ROADMAP.md](../ROADMAP.md).

**Original status: proposal.** Nothing here is accepted until it is recorded in [DECISIONS.md](../DECISIONS.md). The feature freeze still holds: every item fixes, explains or rebalances what already exists, and none adds a mode, account or backend. Items marked **needs decision** change puzzles, scoring or data that are pinned or versioned.

## Order of work

Do the cheap trust and accessibility fixes first, then mobile and progress. Data and puzzle changes come last, because they need source checks and decisions.

### Phase 1 — Trust in results (S, about 2 days)

| Item | Findings | Done when |
| :--- | :--- | :--- |
| Reason line under the mastery badge ("Aktarmasız rotalar içinde en hızlısı", "İpucu kullandın: en fazla 2/3"), and a one-line Pareto explanation in the first briefing | F01 | Every result screen names why its tier was given; E2E asserts the text for a hinted task and a Pareto-slow task |
| Disable İpucu at 3/3 and after arrival | F05 | Unit test on the hint counter; E2E: 4th press does nothing |
| Gap copy as a difference, only when ≥ 1 displayed minute; "eşit" vs "en az" | F08 | No "daha hızlı" claim when the shown times are equal |
| One transfer-count helper for option label, counter, hint and result | F09 | Konak 4 shows the same count everywhere |
| Hint 3 names line + stop; skip transfer points already reached; clear hints on undo and reset | F13 | Regression test on the shared-stop case (two Koruluk rows) |
| Debounce input for ~300 ms after a view change | F12 | Triple-tap E2E on "Rotayı bitir" always lands on the result |

### Phase 2 — Accessibility (S–M, about 3 days)

| Item | Findings | Done when |
| :--- | :--- | :--- |
| Pause dialog uses the same focus trap as "Hakkında ve Veri"; inert background; Escape closes it | F04 | Keyboard E2E: focus in, Tab stays in, Escape returns focus |
| Move focus to the new view's heading on every view change | F10 | `document.activeElement` is not `body` after Başla, a pick or finish |
| Announce result score and mastery, and hint text; clear the live region when leaving play | F10, F23 | Live region holds the result text after finishing |
| Mode/line in option names; text equivalent for diamonds; `aria-pressed` on difficulty | F10 | Accessibility-tree snapshot test |
| Locked stage contrast ≥ 3:1; arrow keys on campaign tabs; "≡" name; translate MapLibre zoom labels | F24, F20 | axe passes; manual check |
| Touch targets ≥ 44 px on coarse pointers | F18 | Bounding-box check in the layout E2E |

### Phase 3 — Mobile map and layout (M, about 4 days)

| Item | Findings | Done when |
| :--- | :--- | :--- |
| On narrow screens collapse the mode legend into one toggle; include overlay heights in camera padding | F07 | At 390×844 and 320×480 start, destination and every option label are inside the visible map area (E2E bounding-box check) |
| Clear map labels on task change; label collision on | F07 | No label from the previous task after "Yeni Görev" |
| Labels and a wider radius count as the hit area on touch | F14 | Tap on a label or 16 px off-centre selects the stop |
| Touch wording instead of "1–9" on coarse pointers | F17 | Text test under touch emulation |
| Result panel opens scrolled to the top; "Rotayı bitir" stays reachable at 768×1024 | F19 | Layout matrix asserts the score and finish button are visible |

### Phase 4 — Progress integrity (M, about 3 days)

| Item | Findings | Done when |
| :--- | :--- | :--- |
| Journal and achievements count every mode that should count; the journal states which modes count | F03 | **Decide first:** which modes count. Then an E2E per mode: completion shows up in Yolculuk Günlüğü |
| Browser/Android Back opens pause or the menu instead of leaving | F11 | Back during play shows the menu |
| Keep the route in progress per task across reload | F11 | Reload mid-route restores the route |
| Share: "Kopyalandı" feedback and the play URL in the text | F22 | Clipboard text ends with the URL |
| Visible note for refused input (closed stop, out-of-range digit) | F21 | Toast shown, existing announcement kept |
| Re-test the difficulty mismatch | F15 | E2E asserts the briefing difficulty for all three buttons |

### Phase 5 — Data credibility (M, **needs decision**)

| Item | Findings | Done when |
| :--- | :--- | :--- |
| Check İZBAN edge costs and the Alsancak branch against the source snapshot; fix the adapter if they are wrong | F06 | Halkapınar–Aliağa cost is close to the timetable; Alsancak is a spur; the dataset version is bumped; campaign solvability is still 100%; benchmark recorded |
| Review ferry costs by direction; show per-source retrieval dates in "Hakkında ve Veri" | F25 | About screen lists dates |

A data change re-scores best routes, so record it as a decision with the new dataset version.

### Phase 6 — Decision density (L, **needs decision**)

| Item | Findings | Done when |
| :--- | :--- | :--- |
| Generator constraint: at least 2 real choice points per task | F02 | Benchmark reports choice points per task; 0% of 1,000 seeds have zero choices |
| Re-author Konak 1–4 so each teaches what its title says; align chapter names with geography | F02, F16 | Each early level has ≥ 2 choices; Konak 2 contains a transfer |
| Optional: undo or move-efficiency in a new scoring version | F27 | Only with a scoring-version decision; old results stay comparable |

This changes daily puzzles and the pinned campaign fingerprints, which conflicts with D-016's compatibility guarantees. Ship it as a new generator and campaign version with a recorded decision, not as a silent change.

**Outcome (D-020):** generator 3.0.0 requires at least 2 choice points (0 of 1,000 benchmark seeds below that; dailies change from 2026-12-23). Campaign revision 2 replaced the 9 levels with fewer than 2 choices, including Konak 1–3; Konak 4 already had enough and kept its puzzle. Disruption offers only Karışık and Zor. The optional F27 row followed separately as scoring 2.0.0 (D-021): a planning bonus for finishing without undo.

## Not planned

- **Clock rollback replays past dailies; no offline reload (F26).** Expected for a backend-free game. Document it instead.
- **English UI (F20, partial).** A scope decision, not an M14 fix. Only the mixed-language map controls are fixed.

## Exit criteria

- Phases 1–4 merged, with regression tests for each finding.
- `make check`, `make e2e` and `make benchmark` all pass, with no benchmark regression.
- The AI playtest is re-run with the same 10 personas and driver:
  - no open high-severity finding from Phases 1–4;
  - the mean accessibility score is at least 75;
  - the mean mobile UX score is at least 70.
- The first **human** beta round from the [beta protocol](../BETA_TESTING_PROTOCOL.md) is run before any claim about player enjoyment.
