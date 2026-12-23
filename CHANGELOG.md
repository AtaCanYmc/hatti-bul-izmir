# Changelog

All notable changes to this project will be documented here.

Versions follow [Semantic Versioning](https://semver.org/) with pre-release tags for the public beta (D-015). The release workflow publishes the section matching the pushed tag as a draft GitHub release.

## [Unreleased]

### Added

- **Yeni: İzmir'in Bir Günü (beta).** Kurgu bir yolcunun yolculuğunu, onun kuralına uyarak planla. Diğer dört mod, puanlama ve ilerlemen değişmedi.
  **New: A Day in İzmir (beta).** Plan a fictional traveller's trip and keep to their rule. The other four modes, scoring and your progress are unchanged. It opens before its playtest, so reports are welcome (D-034).
- Licence notices of the bundled open-source packages ship with the game as `THIRD_PARTY_LICENSES.txt`, linked from "Hakkında ve Veri". The build generates the file and fails if a runtime package has no licence text.

## [0.9.0-beta.2] - 2026-12-24

**Türkçe:** Oyunun görünümü yenilendi: durak tabelaları, bilet ve basılı bir İzmir haritası. Artık her yeni görevde en az iki gerçek seçim var, geri almadan bitirmek ek puan getiriyor ve kısa bir tanıtım turu oyunu öğretiyor. Özgün bir müzik eklendi. İZBAN süreleri düzeltildi, telefonda harita ve dokunma iyileştirildi. İlerlemen korunur; dokuz Seferberlik aşamasının bulmacası değiştiği için yalnız o aşamaların puanı ve ustalığı sıfırlanır.

**English:** A new look built from station signs, a ticket and a printed map of İzmir. Every new task has at least two real choices, finishing without undo earns a bonus, and a short intro tour teaches the game. There is an original soundtrack. İZBAN ride times are corrected, and the map and touch controls work better on phones. Progress is kept; nine campaign levels have new puzzles, so only their scores and mastery are cleared.

Dataset `2026.12.22-izmir-m14`, puzzle generator 3.0.0, scoring 2.0.0. This is the first published GitHub release; `beta.1` stayed a draft.

### Known limits

- Times are game estimates, not a live timetable. Most İZBAN times are estimated from station distances.
- On phones, far İZBAN choices such as Selçuk can lie outside the map. They stay in the list.
- Difficulty has not been tuned with human players yet. [Beta feedback](https://github.com/AtaCanYmc/hatti-bul-izmir/issues/new?template=beta_feedback.yml) is welcome.

### Added

- Soundtrack "Vapur" (D-024): an original 120 s loop at 85 BPM (vibraphone, Rhodes, guitar, brushes), composed and synthesized in `design/audio/compose.py`. It starts on the first click or key, loops without a gap, sits under the effects, fades on mute and pauses while the tab is hidden. The sound toggle covers it; a muted player downloads nothing.
- First-time intro tour from the home screen; spoiler-free visual daily share card.
- GitHub Pages: web app manifest (installable, themed), VideoGame structured data (JSON-LD), no-JavaScript fallback; the deployment smoke test checks them.
- Hidden preview, not part of this release: İzmir'in Bir Günü, short journeys with fictional travellers. It opens only at `?hikaye` and waits for a human playtest and content approval (D-025 to D-033, [state](https://github.com/AtaCanYmc/hatti-bul-izmir/blob/main/docs/roadmaps/story-08-release.md)).

### Changed

- New art direction, Peron (D-022): the interface is station signage hung on a printed map of İzmir.
  - Planning shows where you are on a blue station sign, your trip on a ticket whose punch holes are the transfer allowance, and every way out on a departures board.
  - Briefing is the task ticket; Results is an olive arrival sign with the mastery stamped on the ticket; the campaign is a line strip map per chapter; the journal is a stamp page.
  - Yellow now marks only the player. Options on the map are sign blue, the destination terracotta.
  - The map is printed paper and pale Aegean instead of dark petrol; Overpass joins Atkinson for signs and numbers.
- The map's land and shoreline now come from OpenStreetMap (© OpenStreetMap contributors, ODbL), simplified to about 20 m (D-023). Coastal stops no longer sit in the sea, and the far İZBAN and bus stops are on land.
- Interchanges are drawn as one paper station plate joining their stops, instead of overlapping rings and dashed walks; Konak reads as one hub.
- Decision density (M14 Phase 6, from the AI playtest; D-020):
  - Every new daily (from 2026-12-23), Free Journey and Disruption task has at least two moves with a real choice. Before, about a quarter of daily seeds could be finished in one forced move (F02).
  - Nine campaign levels with fewer than two choices have new puzzles that match their titles: Konak 1 rides one tram line, Konak 2 has a transfer, Konak 3 makes the transfer limit matter (F02, F16). Saved progress keeps them completed, so later levels stay open, but their old scores and mastery are cleared and the tile says "Yeni bulmaca".
  - Disruption offers only Karışık and Zor: a closed stop makes nearly every Disruption task hard, so Kolay and Orta could not be met.
  - On phones, opening the "Hatlar" legend reframes the map below it, so a stop it would cover keeps its label clear of the buttons. When labels cannot all fit, they now cover each other before they cover a button.
- Scoring 2.0.0 (M14 F27; D-021): a new "Planlama" row gives +20 for finishing without undo and +10 with one undo or reset, so planning a route scores more than trial and error. The best score is now 170. Mastery still judges the route only, so undo never costs mastery. Puzzles and dailies are unchanged.
- Moves are decisions: runs without a choice are ridden in one move, duplicate rows merged, visited stops hidden, transfer rows show the target mode, closed stops named and marked.
- Natural Turkish copy: minutes instead of seconds, no seed IDs, no "Referans/tahmini" jargon, Turkish rule errors with stop names.
- Web app restructured (D-017): pure game reducer with discriminated screens and selectors; side effects in hooks; screens, dialogs and components split out of `App.tsx`; `TransitMap` split into style, lifecycle, GeoJSON, camera and label modules that update only changed sources and labels; CSS split by responsibility. ESLint now covers the web app with React Hooks rules and layer boundaries. Gameplay, scoring and visuals unchanged.
- The home map no longer keeps the previous task's route after returning to the menu.
- Documentation describes the game as built: a new README with an English section, player guide, FAQ and wiki, architecture, routing, scoring, data, testing and design documents, and diagrams generated from `design/diagrams/`.

### Fixed

- On phones, the map no longer frames stops under its credit line. The camera now leaves room for the line's real height, so the destination and a required stop stay in sight.
- Tasks that require a stop now say so before the first move: the briefing ticket names it ("Zorunlu durak"), planning shows whether it has been passed, and the map rings it until then. Before, eight campaign levels and about a quarter of the dailies mentioned it only when the route was refused.
- Data credibility (M14 Phase 5, from the AI playtest; D-019, dataset `2026.12.22-izmir-m14`):
  - İZBAN rides had no time for most station pairs and counted as about one second each, so "Aliağa · 19 durak" showed ~7 dk. Those pairs now use a time estimated from the official station distances; Halkapınar–Aliağa is about 66 minutes (F06).
  - Alsancak is a short branch off Halkapınar. The main line runs Hilal–Halkapınar directly (F06).
  - "Hakkında ve Veri" shows when each source was retrieved and explains the İZBAN estimate and why ferry times differ by direction (F25).
  - The 30 campaign levels, the 2026-12-21 and 2026-12-22 dailies and the intro tour keep their puzzles, so saved stars stay on the same tasks (Phase 6 later replaced nine levels, see above). Their best routes and scores use the new times.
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

## [0.9.0-beta.1] - 2026-12-21

Tagged, but its GitHub release stayed a draft; replaced by `0.9.0-beta.2`.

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

