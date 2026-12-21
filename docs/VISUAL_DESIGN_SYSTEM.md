# Visual Design System

Colours, type, map drawing and components for the Körfez direction. The reasons behind it are in [BRAND_IDENTITY.md](BRAND_IDENTITY.md).

[`design/tokens.css`](../design/tokens.css) is the source of truth. This document explains the tokens; if a value differs, the CSS wins. Domain packages must not import it (see [UX_UI_DESIGN.md](UX_UI_DESIGN.md), section 3).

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

Nothing moves without a player action, and next stops do not pulse. With `prefers-reduced-motion`, changes are instant. Sound is undecided (see [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)).

## 9. Rebuilding the assets

```bash
node design/build.mjs
```

This needs Node 20 or later and no packages. It reads `tokens.css` and `data/izmir-frame.json`, checks contrast, and rewrites `logo/`, `capsule/`, `directions.html` and `reference/main-screen.html`. It also writes the HTML sources for the documentation diagrams under `design/diagrams/` and their standalone SVGs under `docs/diagrams/`; see [`docs/diagrams/README.md`](diagrams/README.md). PNG files in `export/` are browser screenshots and must be taken again by hand.

`izmir-frame.json` is artwork geometry and is not a gameplay dataset. Stations and bus stops come from [izmir-open-data-js](https://github.com/AtaCanYmc/izmir-open-data-js) 2.4.0; the coastline is © OpenStreetMap contributors, ODbL. Lines drawn between stations, transfers and the two bus routes are illustrative and unverified.
