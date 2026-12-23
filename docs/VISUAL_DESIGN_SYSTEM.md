# Visual Design System

Colours, type, map drawing and components. The game UI uses the **Peron** direction (D-022). The Körfez palette (D-014) remains for brand assets only: the logo, capsule art and diagrams in `design/`. The reasons behind the brand are in [BRAND_IDENTITY.md](BRAND_IDENTITY.md); the three concepts Peron was chosen from are in [`design/concepts/`](../design/concepts/README.md).

[`design/tokens.css`](../design/tokens.css) is the source of truth. This document explains the tokens; if a value differs, the CSS wins. Domain packages must not import it (see [UX_UI_DESIGN.md](UX_UI_DESIGN.md), section 3).

## Game UI: Peron

The map is the concourse wall; the interface is the signage hung on it. Each screen is built from objects a traveller in İzmir already reads: a station name sign, a departures board, a ticket, a line strip map above a train door, a rubber stamp.

### Principles

1. **The map is the game surface.** The panel is one column on its left edge (400 px on desktop, below the map on phones). Nothing floats over the network except labels and the line filters.
2. **Yellow is the player.** The route, where you are and where you started. Choices are sign blue, the destination terracotta. Yellow is never text and never a button.
3. **One sign per screen.** Planning shows where you are (blue), Results where you arrived (olive, terracotta if the route is invalid), Home the game's name. The sign is the loudest thing on the screen; everything around it is paper and ink.
4. **Objects carry information.** The ticket's punch holes are the transfer allowance; the stamp is the mastery tier; the campaign's stations are levels in unlock order. No decorative numbering, badges or cards.
5. **A line is told by bullet and pattern, then colour.** Every mode keeps its letter and line pattern, so a greyscale screenshot still reads.

### Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#fbfaf5` | Boards, tickets, map labels, stop fill |
| `--paper-warm` | `#f3efe3` | The concourse: panel background behind boards |
| `--rule` | `#d5d1c4` | Row rules on paper |
| `--type-ink` | `#17202b` | Text, casings, the platform strip |
| `--type-soft` | `#546070` | Secondary text |
| `--sign` | `#164a6e` | Aegean sign blue: current stop sign, options on the map and board, primary action |
| `--sign-text` | `#cfe1ea` | Secondary text on sign blue |
| `--olive` | `#5f6b2c` | Arrival sign, mastery stamp, finished campaign levels |
| `--terra` | `#b6492c` | Destination, closed stops, refusals, invalid routes |
| `--player` | `#ffc629` | The player only |
| `--map-land` | `#ebe7dc` | Printed land |
| `--map-sea` | `#c9dee4` | Printed Aegean |
| `--map-coast` | `#9cb9c2` | Coast line |
| `--map-district` | `#7f7a6b` | District names |
| `--map-bus` | `#a89a83` | Bus network, drawn as city fabric |

| Mode | Bullet | Colour | On the map |
|---|---|---|---|
| Metro | M, square | `--line-metro #23408e` | 8 px solid, paper casing |
| İZBAN | İ, square | `--line-izban #b8202f` | 8 px with a paper centre line |
| Tramvay | T, square | `--line-tram #0b6f69` | 5 px solid |
| Otobüs | O, round | `--line-bus #5a4632` | 2.2 px in `--map-bus` |
| Vapur | V, square | `--line-ferry #2a7790` | 3 px dashed, on water only |

Measured contrast (`design/build.mjs` fails the build if a pair drops below 4.5 for text or 3 for lines and marks):

| Pair | Ratio | Pair | Ratio |
|---|---:|---|---:|
| ink on paper | 15.7 | metro on land | 7.7 |
| soft on paper | 6.1 | İZBAN on land | 5.2 |
| soft on concourse | 5.6 | tram on land | 4.9 |
| paper on sign | 9.0 | bus bullet on land | 7.2 |
| sign text on sign | 7.0 | ferry on sea | 3.6 |
| paper on olive | 5.5 | sign on land | 7.6 |
| paper on terra | 5.1 | terra on land | 4.3 |
| ink on yellow | 10.5 | **yellow on land** | **1.3** |

Yellow on land has almost no contrast, so the route always has its ink casing and the current stop an ink ring.

### Type

- **Overpass** (700–900) for signs, stop names, times and scores: the type you look for on a platform. Loaded with Atkinson through the existing Google Fonts link; no npm dependency.
- **Atkinson Hyperlegible Next** (400–800) for sentences, notes and controls.
- Sentence case everywhere. No all-caps labels; district names on the map are the one tracked exception, as on a printed atlas.

### Components

| Component | Where | What it encodes |
|---|---|---|
| Station sign | Planning, Results, Home | Where you are (blue), where you arrived (olive), the game's name; lines that leave from here as bullets; the destination with a terracotta square |
| Ticket | Briefing, Planning, Results | The task: start and destination, target time, difficulty, required and closed stops; while planning, whether a required stop has been passed. Punch holes are the transfer allowance: printed ring = unused, ink = used, terracotta = over the limit. The torn stub carries the mastery rule |
| Departures board | Planning, Home | One row per way out: bullet, destination, line and stop count, minutes, key. Hover and focus mark the row with sign blue, matching the blue stop on the map |
| Itinerary strip | Planning | The route so far as a yellow strip with stations; transfers dashed |
| Interchange plate | Map | A paper bar with an ink rim joining the stops of one verified transfer hub, drawn as the shortest links that join them (no loops). Replaces per-stop rings and dashed walks (D-023) |
| Coastline | Map | OpenStreetMap shoreline simplified to about 20 m, pale sea, warm land, a coast band and a thin shore rule. Credited "© OpenStreetMap" on the map (D-023) |
| Mastery stamp | Results | Olive ring with three pips and the tier word, struck once at an angle; terracotta when invalid |
| Line strip map | Campaign | A chapter is one line; each level a station: filled olive = done, ink ring = open, grey = locked |
| Stamp page | Journal | Achievements as stamps: inked olive when earned, a dashed blank when not |

### Motion

One entrance per view (the panel slides in from the map edge), the stamp landing on arrival, a shake on a refused move. All three stop under `prefers-reduced-motion`.

## Brand assets: Körfez (D-014)

The sections below describe the Körfez palette used by the logo, capsule art and diagrams. The game UI no longer uses it.

## 1. Principles

1. **The gulf is the board.** It is always visible in play and always the darkest area of the map. Water is Aegean petrol; plum is the brand and never water.
2. **Yellow is the player.** Nothing else is yellow.
3. **A line is told by pattern first, colour second.** Every mode must survive a greyscale screenshot.
4. **Bends, not cards.** Corners are 45-degree cuts taken from track. There are no soft rounded cards, shadows or gradients.
5. **Real places, simple lines.** Coast and stations come from data; only the path between them is simplified.

## 2. Colour

| Token | Value | Use |
|---|---|---|
| `--gulf` | `#35173d` | Brand plum: menus, brand header, map credits, signature UI. Never water |
| `--gulf-shelf` | `#47264f` | Raised surface on plum (menu buttons) |
| `--gulf-rule` | `#6b4a72` | Hairlines and disabled items on plum |
| `--sea` | `#123b40` | Aegean petrol: the gulf water on the map, ferry tag ground |
| `--sea-shallow` | `#24545a` | Band along the shore. Graphic, not real depth |
| `--land` | `#cdd6bb` | Land, action areas in panels |
| `--land-fabric` | `#a3b08a` | Bus-stop texture, disabled buttons |
| `--lime` | `#f2f6e9` | Panels, station fill, text on plum and sea |
| `--ink` | `#220c29` | Text, casings, primary button |
| `--ink-soft` | `#5d4a62` | Secondary text on lime |
| `--player` | `#ffc629` | The player's route, options, start, destination |

Measured contrast:

| Pair | Ratio | Pair | Ratio |
|---|---:|---|---:|
| ink on lime | 16.6 | player on sea | 7.7 |
| lime on plum | 14.3 | player on ink | 11.6 |
| lime on sea | 11.1 | ferry on sea | 8.5 |
| land on sea | 8.1 | ferry on sea-shallow | 5.9 |
| ink on land | 12.1 | **ink on sea** | **1.5** |
| ink-soft on lime | 7.3 | **player on land** | **1.0** |

Yellow on land has no contrast at all. The player's route must therefore always have its ink casing, and yellow must never be text on a light surface. Ink on sea is also too weak: ink lines that can cross water (the results baseline route) get a limewash casing. `design/build.mjs` stops with an error if a required pair drops below its limit (4.5 for text, 3 for lines).

There is no separate dark theme: the map already contains both values.

## 3. Transport modes

Each mode has five signals. Any two are enough to identify it.

| Mode | Letter | Colour | Line at 1× | Stop | Contrast |
|---|---|---|---|---|---:|
| Metro | M | `#243c8f` | 8 px solid | Circle | 6.6 on land |
| İZBAN | İ | `#c1152c` | 8 px with a light centre line | Square | 4.1 on land |
| Tramvay | T | `#09716e` | 5 px solid | Small circle | 3.9 on land |
| Otobüs | O | `#38281a` | 3 px solid | Solid dot | 9.4 on land |
| Vapur | V | `#a9e3dc` | 4 px dashed, on water only | Diamond | 8.5 on sea |

- The first palette was rejected because İZBAN and bus became nearly identical in simulated deuteranopia (OKLab distance 5 of 100). The current minimum between land modes is 11 across normal, protan, deutan and tritan vision.
- Simulation is not proof. Test with colour-blind players before release.
- Ferry is the only mode allowed on the gulf, and it never crosses land.
- Letters follow the interface language. Pattern, shape and colour do not change.
- These are HATTI BUL's colours, not operator colours. Do not "correct" them to match signage.

**Mode tag:** letter above a sample of the line pattern, on a tile with two cut corners. The ferry tag carries its own piece of sea. Use tags in lists, filters and legends. On first use and in filters, always add the written name.

## 4. Map

Draw in this order, bottom to top:

1. Land
2. Fabric: real bus stops, 3 px, decorative, never clickable
3. Sea (`--sea`) with shore band (`--sea-shallow`)
4. District names
5. Ferry, bus, tram, İZBAN, metro, each with a land-coloured casing so crossings read clearly
6. Stops, then interchanges (white circle, ink ring)
7. The player's route: 12 px yellow in a 20 px ink casing
8. Valid next stops, start, destination, current position
9. Stop names with a halo of the ground colour

### Schematic rules

- The coastline is never simplified beyond noise removal, and never moved.
- Lines run only horizontally, vertically or at 45 degrees, with one bend radius.
- A station stays as close as possible to its real position. Aim for under 500 m. In the reference frame the typical shift is about 100 m, and one station at the edge of the city exceeds the aim (Katip Çelebi Üniversitesi, about 1.1 km).
- Parallel lines keep at least one line width between them.
- A bend must not suggest a stop or transfer that does not exist. Interchanges are drawn only for verified transfers (D-006).

### Zoom

| Level | Show |
|---|---|
| City | Rail, ferry, interchanges, start, destination |
| District | All stops, bus lines relevant to the task, main names |
| Street | Every stop name |

Line weights stay constant on screen, not on the map. Bus lines are hidden by default unless they touch the route or the task, since the source lists 448 of them.

## 5. Typography

**Atkinson Hyperlegible Next**, one family, SIL Open Font License. It was designed to keep similar characters apart. Turkish needs that more than most languages: `I ı İ i l 1` all appear in station names.

| Token | Size | Weight | Use |
|---|---:|---:|---|
| `--text-2xl` | 44 | 800 | Results, menu titles |
| `--text-xl` | 30 | 800 | The task |
| `--text-lg` | 22 | 800 | Section titles in full-screen views |
| `--text-md` | 17 | 400, 800 | Stops, rules, buttons |
| `--text-sm` | 15 | 400, 600 | Details |
| `--text-xs` | 13 | 400 | Credits only |

- Map names: 14 px at weight 600, start and destination 20 px at 800, districts 19 px at 400.
- Use sentence case. All caps is reserved for the wordmark.
- Set `lang="tr"` on the page, or browsers will capitalise `i` wrongly.
- The wordmark is drawn. Do not type the logo.
- Load the `latin-ext` subset. The reference files use Google Fonts; ship a self-hosted copy in the game and add it to the asset register.

## 6. Space and shape

- 4 px base: 4, 8, 12, 16, 24, 32, 48.
- Minimum target: 44 × 44 px.
- `--bend` (14 px) cuts two opposite corners of things that act on the route: the primary button, key badges, mode tags, the filter bar. Everything else is square.
- Group with space and surface colour first, then a 2 px ink rule. No shadows.

## 7. Iconography

- 24 px grid, 2.5 px stroke, flat ends, 45-degree bends.
- Draw only what words cannot say faster. "Geri al" and "Sıfırla" are text buttons.
- Required marks: start (solid), destination (ring), current stop, next stop (dashed ring and number), transfer, satisfied, failed.
- No vehicle pictures and no map pins, in the interface or the logo.

## 8. Motion and sound

| Moment | Motion |
|---|---|
| A stop is added | The yellow line grows along the track to it, 180 ms |
| Undo | The same movement backwards |
| Invalid choice | The stop does not move; the reason appears in the panel |
| Task solved | The whole route redraws once from start to destination |

Nothing moves without a player action, and next stops do not pulse. With `prefers-reduced-motion`, changes are instant. Sound is the "Vapur" loop and short effects, with one mute button (D-024).

## 9. Rebuilding the assets

```bash
node design/build.mjs
```

This needs Node 20 or later and no packages. It reads `tokens.css` and `data/izmir-frame.json`, checks contrast, and rewrites `logo/`, `capsule/`, `directions.html` and `reference/main-screen.html`. It also writes the HTML sources for the documentation diagrams under `design/diagrams/` and their standalone SVGs under `docs/diagrams/`; see [`docs/diagrams/README.md`](diagrams/README.md). PNG files in `export/` are browser screenshots and must be taken again by hand.

`izmir-frame.json` is artwork geometry and is not a gameplay dataset. Stations and bus stops come from [izmir-open-data-js](https://github.com/AtaCanYmc/izmir-open-data-js) 2.4.0; the coastline is © OpenStreetMap contributors, ODbL. Lines drawn between stations, transfers and the two bus routes are illustrative and unverified.
