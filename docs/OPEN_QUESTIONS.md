# Open Questions

This document prevents unresolved assumptions from becoming accidental implementation facts. Close questions with evidence and update `DECISIONS.md` where the answer changes architecture or product scope.

## Product and game design

- [ ] Does dark water with light land read correctly to first-time players?
- [ ] Is "HATTI BUL" free to use as a trademark and store name?
- [ ] Should Daily Challenge be the default home action or should players choose a mode first?
- [ ] How long should a typical first task take?
- [ ] Should a player be allowed to use the same route line multiple times in one journey?
- [ ] What exactly counts as a transfer: service change, line change, mode change, or any boarding change?
- [ ] Should loops/revisiting a stop be forbidden, penalized or allowed in some scenarios?
- [ ] How many challenge constraints can be shown before the task becomes cognitively heavy?

## Data quality

- [ ] Which transport modes have complete enough source data to activate first?
- [ ] Do all sources expose stable IDs and ordered direction-specific route patterns?
- [ ] Which sources contain usable schedules versus only distances/station order?
- [ ] How are ferry routes and direction/operating day represented?
- [ ] Which intermodal transfers are source-backed, and which need manual review?
- [ ] What is each data source's license, attribution and redistribution policy?
- [ ] How should stale or missing source data affect an existing public challenge?
- [ ] What is the safest way to match shared interchange facilities across different source systems?

## Technical

- [ ] What exact MapLibre style/tile provider will be used, and under what terms?
- [ ] Is a monorepo tool needed at the initial scale, or should the first implementation stay simpler?
- [ ] Is a Python pipeline necessary, or can TypeScript/Open Data CS handle the first normalized dataset?
- [ ] Which browser test runner best fits the first UI scaffold?
- [ ] Should generated data bundles be committed to Git or published as build artifacts?
- [ ] How long should old dataset versions be retained?

## Platform and release

- [ ] What player feedback threshold justifies Steam evaluation?
- [ ] Is touch-first mobile interaction a separate product design or a responsive adaptation?
- [ ] Does the game benefit from audio, controller support or native packaging?

## Rules for closing questions

When resolving an item:

1. Link evidence (source docs, fixture, prototype result or playtest).
2. Record the answer and any caveat.
3. Update the relevant document.
4. Add a decision record if the answer materially changes scope or architecture.
5. Remove the open checkbox only after the change is reflected in the repository.
