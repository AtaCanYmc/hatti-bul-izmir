# Open Questions

Questions without an accepted answer, so that an assumption does not quietly become a fact. When one is answered, link the evidence, update the document it affects, and record a decision if scope or architecture changes. Then move it to the second table.

## Open

| Question | What would answer it |
|---|---|
| Is "HATTI BUL" free to use as a trademark and store name? | A trademark search, before any store page |
| How long does a first task take, and is it clear? | The [beta sessions](BETA_TESTING_PROTOCOL.md) |
| Do the difficulty labels match what players feel? | The beta sessions |
| Do story journeys make the game more engaging? | The [story playtest](playtests/STORY_PLAYTEST_PROTOCOL.md) (D-032) |
| How does the game run on real phones? | Device testing; so far only emulation |
| When can İZBAN estimates be replaced? | Importing the full timetable from the open data API (D-019) |
| How long should old dataset versions be kept? | A policy, before the next dataset release |
| What player interest would justify looking at Steam? | Roadmap M7 |

## Answered

| Question | Answer |
|---|---|
| What counts as a transfer? | A change of route between two rides ([Routing Engine](ROUTING_ENGINE.md#2-transfers)) |
| May a route pass the same stop twice? | The rules allow it at −15 points, but the game does not offer stops already on the route ([Challenges and Scoring](CHALLENGES_AND_SCORING.md#4-score)) |
| Which modes come first? | All five are active ([Transport Data](TRANSPORT_DATA.md#2-what-is-in-the-game)) |
| Which transfers are trusted? | Only reviewed ones in the registry (D-006) |
| What happens to published puzzles when data changes? | They are pinned (D-019) |
| How are data licenses handled? | [License Audit](LICENSE_AUDIT.md) |
| Which map tiles are used? | None. The map is drawn from local data; the coast is from OpenStreetMap (D-023) |
| Python or TypeScript for the pipeline? | TypeScript. Python is used only for the coastline and the soundtrack |
| Is the data bundle committed? | Yes, with its sources |
| Which browser test runner? | Playwright (D-013) |
| Does the game have sound? | Effects and the "Vapur" loop, with one mute button (D-024) |
| Is mobile a separate design? | No, one responsive layout ([UI Design Guidelines](UI_DESIGN_GUIDELINES.md#5-phones-and-small-windows)) |
| Dark or light water? | Pale water and warm land (D-022) |
