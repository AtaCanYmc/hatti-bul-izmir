# Beta Testing Protocol (15–30 players)

Goal: decide whether `0.9.0-beta.x` is ready for a stable `1.0.0` by measuring onboarding, difficulty, enjoyment, replayability and mobile usability with real players. Feature freeze holds; findings become bug fixes, tuning or post-1.0 backlog.

## 1. Recruitment

| Segment | Target | Why |
| --- | --- | --- |
| Daily İzmir transit riders | 6–10 | Data credibility, local knowledge |
| İzmir residents, occasional riders | 5–10 | Core audience |
| Non-İzmir puzzle players | 4–10 | Onboarding without local knowledge |

- At least 40% complete the session on a phone, with both iOS and Android represented.
- Include at least 2 keyboard-only or screen-reader users if available.
- Consent: players agree that anonymized notes and their public GitHub feedback are used to improve the game. Collect no names in notes; use `P01`–`P30`.

## 2. Session formats

- **Moderated (≥8 players, 30 min, in person or video):** think-aloud, moderator observes and takes notes against the script below.
- **Unmoderated (rest):** link + instructions; player fills the [beta feedback form](https://github.com/AtaCanYmc/hatti-bul-izmir/issues/new?template=beta_feedback.yml). If a player does not want a GitHub account, the moderator transcribes answers into an issue without identifying data.
- **Return check (all):** ask players to open the Daily task again on day 2 and day 3; record whether they did (self-report only; the game has no analytics).

## 3. Moderated script

| Min | Task | Observe |
| --- | --- | --- |
| 0–2 | Open the link cold. "What do you think this is?" | First impression, comprehension of the pitch |
| 2–8 | "Play today's task." No help unless stuck > 60 s | Time to first move, misreads of next stops, transfer label, finish button |
| 8–15 | Campaign: play Konak 1 and 2 | Unlock understanding, mastery stamps |
| 15–20 | Disruption task | Whether simulated closure is understood as fiction |
| 20–23 | Use a hint, undo, filter buses on | Discoverability of controls |
| 23–30 | Feedback form + open questions | Ratings and quotes |

Open questions: What was confusing? When did you feel clever? Would you play tomorrow? What would you tell a friend it is?

## 4. Measures and thresholds

| Area | Measure | Ready for 1.0 when |
| --- | --- | --- |
| Onboarding | Moderated: first valid move without help; form onboarding score | ≥ 80% unaided first move; median ≥ 4/5 |
| Difficulty | Form distribution; moderated completion of Daily | ≥ 60% "Balanced" or "Slightly"; ≥ 85% complete Daily |
| Enjoyment | Form 1–5 | Median ≥ 4 |
| Replayability | "Come back tomorrow?" + day 2/3 self-report | ≥ 50% "probably/definitely yes"; ≥ 30% report returning |
| Mobile | Form mobile score; moderated mis-taps | Median ≥ 4; no blocking issue |
| Stability | Bug reports with severity | Zero open crash or data-loss bugs |
| Data trust | Transit-data bug reports | All triaged; confirmed ones fixed in dataset |

These are targets, not results. Report actual numbers with sample size; do not extrapolate from fewer than 15 completed sessions.

## 5. Triage

- Label: `beta-feedback`, plus `bug` / `enhancement` / `data`.
- Severity: S1 crash, progress loss, wrong transit data; S2 blocks a task; S3 confusing; S4 polish.
- Weekly review: S1–S2 fixed in the next `0.9.0-beta.N`; S3–S4 scheduled or recorded in `docs/OPEN_QUESTIONS.md`.

## 6. Exit report

One page in `docs/` with: sessions completed per segment and device, the measures above with actual values, top 5 issues with links, decision (ship 1.0, another beta, or redesign item) recorded in `docs/DECISIONS.md`.
