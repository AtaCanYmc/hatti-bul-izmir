# Art direction concepts (proposal)

Three directions for the redesign, drawn with the game's real data: the network, coastline and districts from the dataset, and the first Free Journey task, Poligon to Kavaflar. The planning screen shows the moment the player reaches Konak after the metro ride, with the four moves the game really offers there. Nothing here ships. The mockups are static HTML (`a-atlas.html`, `b-masa.html`, `c-peron.html`, opened with `?s=home|plan|result`), drawn by `map.js` from `data.js`.

Each concept has a contact sheet (desktop 1440×900 top, phone 390×844 bottom): `concept-a.png`, `concept-b.png`, `concept-c.png`. Open the HTML files to see a concept live; `?s=home`, `?s=plan` or `?s=result` picks the screen.

## A. Kent Atlası

A plate from a printed city atlas. Warm paper, a lithographic sea of hairlines, and grid letters and numbers in the margin. The map is a framed plate; a narrow "leaf" beside it holds the trip as an itinerary. Each move names the grid square it leads to. Type: Archivo in its condensed and expanded widths for place names and headings, italic for water as atlases do, Atkinson Hyperlegible Next for reading text.

- **Originality:** high. Grid references give the margin a job: they tie the list to the map without decorative numbering.
- **Hierarchy:** calm and clear. The trip title, where you are, then the moves.
- **Usability:** good on desktop. On phones the map takes half the screen and the itinerary scrolls under it. Grid squares change with the viewport, so each reference has to be computed live.
- **Game feel:** the weakest of the three. It reads as a beautiful document more than a game. It needs motion to feel played, for example the route drawn in like ink.
- **Risk:** hairlines and ruled lists sit close to the generic broadsheet look. Only the cartographic content keeps it from becoming that.

## B. Masa Oyunu

The game as a printed board on a table. The trip is a punched ticket: each allowed transfer is a punch hole. You move a wooden peg, the destination is a flag, and the result stamps the ticket ("USTA 3/3"). Type: Bricolage Grotesque for display, Atkinson Hyperlegible Next for text. Palette: olive table, Aegean sea, board paper, terracotta stamp.

- **Originality:** high. The ticket and the stamp are the most memorable objects across the three.
- **Hierarchy:** the ticket competes with the map. The board frame and the table take space from the map, most of all on phones.
- **Usability:** the moves are a 2×2 grid of tokens, which is the "repeated cards" pattern the brief rules out. On phones the ticket pushes the moves below the first screen.
- **Game feel:** the strongest. A punch, a peg and a stamp give natural tactile feedback.
- **Risk:** skeuomorphism. It can tip into theme-park decoration and age quickly.

## C. Peron

Station wayfinding hung on the map. The map fills the screen. A blue station sign names where you are, with the lines that stop there. A departures board lists the moves: line badge, direction, stops, minutes. On arrival the sign turns olive and names the destination; the board becomes the journey as legs. Type: Overpass, which descends from highway signage lettering, for signs; Atkinson Hyperlegible Next for text. The lines the player can't use from here are dimmed.

- **Originality:** medium to high. It draws on İzmir's own station signs and the language of departure boards rather than generic app UI.
- **Hierarchy:** the clearest. The sign answers "where am I" and "where to", the board answers "what can I do", and the map shows both.
- **Usability:** the best. The map stays the full surface on desktop. On phones the order is sign, map, board, which matches the order of the player's decisions.
- **Game feel:** moderate. It risks reading as a transit app. It needs one game moment of its own: a sign that flips on arrival, or a board that updates row by row.
- **Risk:** the board is still a list. Its job is clear, but it must not grow into a dashboard.

## Findings that apply to any direction

- **Coastline:** the coastline in the game's data is a coarse polygon. In all three concepts it shows as straight edges at sea; see the home screens. A more detailed coastline, as a static data file with no new dependency, would be the largest single gain for making the map the main surface.
- **Labels:** the four stops called Konak (metro, bus, tram pier, ferry) sit within about 150 m of each other. Their markers overlap at every zoom. Whichever direction is chosen needs a "hub" treatment that groups them.
- **Fonts:** each concept adds one font family through the Google Fonts link the game already uses: Archivo, Bricolage Grotesque or Overpass. None adds an npm or runtime dependency.
- **Not drawn yet:** Briefing, Campaign and Journal have no concepts yet. They get their own compositions once a direction is chosen.

## Recommendation

C as the base, because it is the clearest for the player and keeps the map as the main surface. From B, take two objects as its game layer: transfer allowance as punch holes, and mastery as a stamp on arrival. Keep A's lithographic sea texture as an option to try on C's pale sea.

## Outcome

Chosen: C (Peron) with B's ticket punches and mastery stamp, recorded as D-022 and built into `apps/web`. See [VISUAL_DESIGN_SYSTEM.md](../../docs/VISUAL_DESIGN_SYSTEM.md).
