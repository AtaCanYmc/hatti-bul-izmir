# Changelog

All notable changes to this project will be documented here.

Versions follow [Semantic Versioning](https://semver.org/) with pre-release tags for the public beta (D-015). The release workflow publishes the section matching the pushed tag as a draft GitHub release.

## [Unreleased]

### Added

- Release preparation for İzmir'in Bir Günü (STORY-08, D-033): the menu and "Hakkında ve Veri" say that its people and stories are fictional, the live-site smoke test covers the preview, and `docs/roadmaps/story-08-release.md` holds the measurements, open gates and opening steps. The mode is still hidden.
- Playtest kit for İzmir'in Bir Günü (STORY-07, D-032): a protocol and empty results sheet, a balanced corpus (`make story-corpus`), and preview links that open one journey with its story or without it. New stories no longer reuse a name or reason from the last six, and a trip never starts and ends at places with the same name.
- İzmir'in Bir Günü, playable as a preview at `?hikaye` (STORY-05, D-030): a travel pass introduces a person, their trip and one rule; planning shows where the rule stands in one line and rings a stop to visit on the map; the result stamps the pass or names the broken rule. Retry keeps the story, a reload restores it. Hidden from players until the screens are approved, and valid stories count in the journal and achievements, never in the campaign or the daily streak. An unfinished story that an update has changed is not resumed; the home screen says so (STORY-06, D-031).
- Story journeys for İzmir'in Bir Günü (STORY-04, D-029): each story gets a solver-checked trip on which its rule matters and leaves a real choice, or fails visibly. `make story-benchmark` measures 2,000 journeys per rule family. Stories about allowed modes are gone, because that rule never changes a route on this network. Not used by the game yet.
- Story catalog for İzmir'in Bir Günü (STORY-03, D-028): `src/stories/` draws a premise from a seed and writes a two-sentence Turkish brief, an unambiguous rule and a one-sentence outcome that follows the route validator. A content linter runs in the tests; `make story-sample` refreshes the report and proofreading sheet. Not used by the game yet.
- Story portraits for İzmir'in Bir Günü (STORY-02, D-027): an original layered SVG renderer for the travel-pass photo, four outcome expressions, a neutral fallback, and a dev-only gallery at `apps/web/gallery.html`. Not used by the game yet.
- Story characters for İzmir'in Bir Günü (STORY-01, D-026): `src/characters/` draws a fictional traveller from a seed, with persona and appearance from separate versioned catalogs and random streams. `make character-sample` reports a 1,000-seed sample. Not used by the game yet.
- Soundtrack "Vapur" (D-024): an original 120 s loop at 85 BPM (vibraphone, Rhodes, guitar, brushes), composed and synthesized in `design/audio/compose.py`. It starts on the first click or key, loops without a gap, sits under the effects, fades on mute and pauses while the tab is hidden. The sound toggle covers it; a muted player downloads nothing.

### Changed

- Documentation now describes the game as built: a rewritten README with a fuller English section, corrected player guide and FAQ, and new versions of the architecture, domain, routing, scoring, data, testing, game, UX and UI documents. The diagram of the replaced layout is gone.
- The map's land and shoreline now come from OpenStreetMap (© OpenStreetMap contributors, ODbL), simplified to about 20 m (D-023). Coastal stops no longer sit in the sea, and the far İZBAN and bus stops are on land.
- Interchanges are drawn as one paper station plate joining their stops, instead of overlapping rings and dashed walks; Konak reads as one hub.

- New art direction, Peron (D-022): the interface is station signage hung on a printed map of İzmir.
  - Planning shows where you are on a blue station sign, your trip on a ticket whose punch holes are the transfer allowance, and every way out on a departures board.
  - Briefing is the task ticket; Results is an olive arrival sign with the mastery stamped on the ticket; the campaign is a line strip map per chapter; the journal is a stamp page.
  - Yellow now marks only the player. Options on the map are sign blue, the destination terracotta.
  - The map is printed paper and pale Aegean instead of dark petrol; Overpass joins Atkinson for signs and numbers.

- Decision density (M14 Phase 6, from the AI playtest; D-020):
  - Every new daily (from 2026-12-23), Free Journey and Disruption task has at least two moves with a real choice. Before, about a quarter of daily seeds could be finished in one forced move (F02).
  - Nine campaign levels with fewer than two choices have new puzzles that match their titles: Konak 1 rides one tram line, Konak 2 has a transfer, Konak 3 makes the transfer limit matter (F02, F16). Saved progress keeps them completed, so later levels stay open, but their old scores and mastery are cleared and the tile says "Yeni bulmaca".
  - Disruption offers only Karışık and Zor: a closed stop makes nearly every Disruption task hard, so Kolay and Orta could not be met.
  - On phones, opening the "Hatlar" legend reframes the map below it, so a stop it would cover keeps its label clear of the buttons. When labels cannot all fit, they now cover each other before they cover a button.

- Scoring 2.0.0 (M14 F27; D-021): a new "Planlama" row gives +20 for finishing without undo and +10 with one undo or reset, so planning a route scores more than trial and error. The best score is now 170. Mastery still judges the route only, so undo never costs mastery. Puzzles and dailies are unchanged.

### Fixed

- On phones, the map no longer frames stops under its credit line. The camera now leaves room for the line's real height, so the destination and a required stop stay in sight.
- Tasks that require a stop now say so before the first move: the briefing ticket names it ("Zorunlu durak"), planning shows whether it has been passed, and the map rings it until then. Before, eight campaign levels and about a quarter of the dailies mentioned it only when the route was refused.
- Data credibility (M14 Phase 5, from the AI playtest; D-019, dataset `2026.12.22-izmir-m14`):
  - İZBAN rides had no time for most station pairs and counted as about one second each, so "Aliağa · 19 durak" showed ~7 dk. Those pairs now use a time estimated from the official station distances; Halkapınar–Aliağa is about 66 minutes (F06).
  - Alsancak is a short branch off Halkapınar. The main line runs Hilal–Halkapınar directly (F06).
  - "Hakkında ve Veri" shows when each source was retrieved and explains the İZBAN estimate and why ferry times differ by direction (F25).
  - The 30 campaign levels, the 2026-12-21 and 2026-12-22 dailies and the intro tour keep their puzzles, so saved stars stay on the same tasks. Their best routes and scores use the new times.
  - The new data showed that Disruption tasks could come without a closed stop and that Free Journey could repeat a trip within a few tasks. A Disruption task now always closes a stop, and no Free Journey or Disruption trip repeats within eight tasks in a row.
  - On phones the empty space in the map legend row no longer blocks taps on a stop label underneath it.
- Progress integrity (M14 Phase 4, from the AI playtest):
  - Free Journey and Disruption wins now count toward Yolculuk Günlüğü and the achievements, so a Disruption win unlocks "Kesinti Çözücü". The intro tour counts for nothing, and the journal says which modes count (F03, D-018).
  - Browser and Android Back during play opens the pause menu instead of leaving the game (F11).
  - A reload mid-route brings the route and the hints used back in the same tab (F11).
  - The daily share text ends with the game's address; a failed copy says so on screen and to screen readers (F22).
  - Refused input shows a short note as well as the announcement: a closed stop, a number key with no option, finishing before the destination (F21).
  - A chosen difficulty is now the difficulty you get. Where the generator used to fall back to another tier, a few derived seeds are tried in a fixed order, so the puzzle is still the same for every player (F15).
- Mobile map and layout (M14 Phase 3, from the AI playtest):
  - On screens 900px wide or narrower the five mode filters fold behind one "Hatlar (n/5)" toggle, so the legend no longer covers stops (F07).
  - Stop labels stay inside the map and clear of the legend, zoom buttons and credits: each label goes above, below or beside its stop, slides sideways near an edge, and the destination and options are placed first. The camera leaves room for the label above the top stop (F07).
  - A hover from the previous task no longer leaves its label on the next task's map (F07).
  - On touch screens a tap up to 24px from an option's stop picks it, and so does a tap on its map label (F14).
  - Touch screens no longer suggest the 1–9 keys (F17).
  - Briefing, planning and the result open scrolled to the top; reaching the destination scrolls "Rotayı bitir" into view (F19).
  - "Kapat" in the tip box is no longer squeezed by long tip text.
- Accessibility (M14 Phase 2, from the AI playtest):
  - Dialogs: Escape and Tab work even when focus was lost to the page (F04). The game behind an open dialog is inert. Closing a dialog returns focus to its opener or the current view's heading.
  - Focus moves to the new view's heading after "Başla", a move, finishing and returning to the menu.
  - Screen readers hear hints and the result (score, mastery and why). The live region clears when leaving play (F23).
  - Option names include the transport mode and line. Mastery diamonds are hidden from screen readers next to their text. The difficulty buttons report their pressed state. The menu button is named for what it does ("Duraklat" or "Ana menüye dön").
  - Campaign chapter tabs follow the tabs pattern: arrow keys, Home and End.
  - Locked stages use explicit colours with at least 4.5:1 text contrast instead of 55% opacity.
  - MapLibre zoom buttons are labelled in Turkish.
  - Touch screens: every control is at least 44×44 px (F18).
- Results explain themselves (M14 Phase 1, from the AI playtest): a reason line under the mastery badge (Pareto mastery, hint cap, or which route beats yours), and the briefing states the mastery rule. Scoring and mastery rules are unchanged.
- Trade-off note reports the time gap instead of the other route's duration, says "1 dakikadan az" for sub-minute gaps, and no longer claims "en az aktarma" when a route with the same transfers is faster.
- İpucu is disabled after 3/3 and at the destination; hints clear on every move, undo and reset; hint 1 counts the transfer of leaving the current line; hint 2 skips walks at the stop you stand on; hint 3 names the line.
- A walk before the first ride is no longer labelled "aktarma" (it never counted as one).
- Result actions stay disabled for 350 ms, so a multi-tap on "Rotayı bitir" no longer skips the result screen.
- Free Journey and Disruption no longer repeat after four tasks; difficulty choice no longer replaces the daily puzzle; the daily date refreshes at Istanbul midnight without a reload; the map reference route now respects waypoints, closures and the transfer limit; hints and announcements reset for each new task (D-016).
- Result note quoted the reference transfer count instead of the player's; hints could steer back through visited stops.

### Added

- First-time intro tour from the home screen; spoiler-free visual daily share card.
- GitHub Pages: web app manifest (installable, themed), VideoGame structured data (JSON-LD), no-JavaScript fallback; the deployment smoke test checks them.
- Documentation hub (`docs/README.md`) grouping every document by reader.

### Changed

- Web app restructured (D-017): pure game reducer with discriminated screens and selectors; side effects in hooks; screens, dialogs and components split out of `App.tsx`; `TransitMap` split into style, lifecycle, GeoJSON, camera and label modules that update only changed sources and labels; CSS split by responsibility. ESLint now covers the web app with React Hooks rules and layer boundaries. Gameplay, scoring and visuals unchanged.
- The home map no longer keeps the previous task's route after returning to the menu.
- Moves are decisions: runs without a choice are ridden in one move, duplicate rows merged, visited stops hidden, transfer rows show the target mode, closed stops named and marked.
- Natural Turkish copy: minutes instead of seconds, no seed IDs, no "Referans/tahmini" jargon, Turkish rule errors with stop names.

- README rewritten: centered hero with light/dark logo, how-to-play steps, feature table, measured quality table, tech stack, English summary; screenshots, GIF and social images regenerated from the current build.
- Player Guide, FAQ and wiki describe the intro tour, decision-first moves, closed stops and the visual share card.
- Documentation diagrams (README pipeline, logical architecture, planning layout) are now standalone KÖRFEZ SVGs generated from `design/diagrams/`.

## [0.9.0-beta.1] - Not yet released

First public beta candidate: browser game on GitHub Pages with the 5-mode İzmir dataset (`2026.12.21-izmir-m5`), 30-level campaign, Europe/Istanbul daily task, free journey and simulated disruption modes.

### Added

- Public beta launch kit: production smoke tests (local build and post-deploy), draft-release workflow, Open Graph/Twitter metadata, social artwork, touch icon and sitemap generated from the real game (`npm run media`), Turkish player guide, FAQ, wiki pages, beta testing protocol, launch copy, issue and beta feedback templates.
- App version shown in "Hakkında ve Veri".

- Initial product, game design, data, architecture and AI-development documentation pack.
- Brand identity, visual design system and UI guidelines, with logo, capsule and main-screen reference files in `design/`.
- M11 Playwright E2E suite (Chromium, Firefox, WebKit, mobile) with CI job and failure artifacts; golden campaign/daily fingerprints; release checklist (D-013).
- Visible data-source and license credits in "Hakkında ve Veri"; favicon and meta description.

### Changed

- Public name is now HATTI BUL: İzmir (D-011).

### Fixed

- Mobile map: the board stays pinned above a scrolling panel and the camera pads around the wrapped filters, so the network stays visible and playable at 360×640.
- WebGL, AudioContext and clipboard failures no longer throw; the map shows a notice and the panel stays playable.
- Dialogs move focus in, trap Tab, close on Escape and restore focus; map labels are hidden from screen readers instead of announced as "Map marker" buttons; sound toggle label matches its visible text.
- Google Fonts stylesheet no longer blocks first paint.
- Desktop next-stop list grows into free panel height instead of clipping options behind an inner scroll.

### Security

- Dev dependency vitest 5.1.2 resolves tinypool and @vitest/mocker advisories (GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr, GHSA-qxg6-89mg-rqv8, GHSA-82fw-gwwq-j7x9).

