# Brand Identity

The identity of HATTI BUL: İzmir: what it stands on, how the logo works, and how it appears on Steam. Colour, type and tokens are specified in [VISUAL_DESIGN_SYSTEM.md](VISUAL_DESIGN_SYSTEM.md); screens in [UI_DESIGN_GUIDELINES.md](UI_DESIGN_GUIDELINES.md). Status: D-012 in [DECISIONS.md](DECISIONS.md).

This page covers the brand: name, logo and store art, in the Körfez direction. The game's own interface now uses Peron (D-022).

## 1. The name

"Hattı bul" means "find the line". It is an instruction, which is the right tone for a puzzle.

| Use | Form |
|---|---|
| Public name, in text | HATTI BUL: İzmir |
| Where only ASCII is accepted (file names, URLs, some store fields) | HATTI BUL: Izmir |
| City identifier | IZMIR |
| Short form, after first mention | HATTI BUL |

`HATTI` ends in a dotless I. `İzmir` starts with a dotted İ. They are different letters, so never auto-capitalise the name: in code, use `toLocaleUpperCase("tr")` for Turkish text and never transform the name at all.

The name is not translated. International store pages explain it in the first line of copy ("HATTI BUL means *find the line*"), not on the artwork.

## 2. Three directions explored

Each starts from a different source: the place, the language, and the machinery. The boards use the same real geography, so they can be compared fairly.

### A. Körfez (the gulf)

![Direction A](../design/export/direction-a-korfez.png)

İzmir bends around water. Every good route is a decision about the gulf: go around it or cross it. The gulf is therefore the largest and darkest shape on screen, and the lines are the pieces.

- **Strengths:** İzmir is recognisable with no label. One dark field and one light field make lines easy to read. The gulf is natural empty space for the name, so map, capsule and menu share one composition.
- **Weaknesses:** tied to this city, so a later city would need its own defining shape. Dark water with light land reverses map convention, which needs one playtest. A plum and olive palette is less instantly "game" than neon on black.

### B. Nokta (the dot)

![Direction B](../design/export/direction-b-nokta.png)

HATTI has no dot, İzmir does. One red dot moves through the name, the city and the puzzle. The map is drawn only from ESHOT bus stop positions.

- **Strengths:** the sharpest idea for Turkish readers, very cheap to produce, striking in print.
- **Weaknesses:** the joke is lost on players who do not read Turkish. There are no lines in a game about lines. Using one accent colour leaves no room for five transport modes. The coast is only implied.

### C. Makas (the railway switch)

![Direction C](../design/export/direction-c-makas.png)

The map as a signal-box panel: enamel tiles, with lamps that light along the route.

- **Strengths:** the most tactile, with obvious feedback for every move and a strong sound direction.
- **Weaknesses:** it casts the player as an operator, while [GAME_DESIGN.md](GAME_DESIGN.md) says the player is a route strategist. Tiles blur the coast and force stations off their places. It is close to the control dashboard the brief rules out.

### Recommendation: A, Körfez

| Requirement | A. Körfez | B. Nokta | C. Makas |
|---|---|---|---|
| İzmir's real geography is recognisable | Strong | Partial | Weak |
| Five modes stay distinct | Strong | Weak | Partial |
| Lines feel like gameplay | Strong | Weak | Strong |
| Works without Turkish | Strong | Weak | Strong |
| Fits the player's role | Strong | Strong | Weak |

Körfez is the only direction without a failure on a hard requirement. It borrows one thing from each of the others: real bus stops as a quiet land texture (B), and a route that visibly lights up one stop at a time (C).

The rest of this document specifies Körfez.

## 3. Idea and personality

**The city bends around the gulf. You find the line.**

| We are | So we | We avoid |
|---|---|---|
| Intelligent | show the rule, then trust the player | hints that solve the puzzle |
| Minimal | use flat shapes and one typeface | gradients, glass, glow, drop shadows |
| Contemporary | draw with today's network data | nostalgia, retro tickets |
| Playful | let the player's yellow line be the loudest thing | mascots, confetti, exclamation marks |
| Local | use İzmir's own shapes and words | clock tower, evil eye, seagulls, palm trees |

## 4. Logo

All files are in [`design/logo`](../design/logo).

### Symbol

![Symbol](../design/logo/symbol-on-gulf.svg)

The symbol is a reduced map. The olive line is the city wrapping around the gulf, open to the west as in reality. The yellow line is the player crossing it, from a solid start to an open destination. It is not a letter, a vehicle or a pin.

### Wordmark

![Horizontal lockup](../design/logo/horizontal-on-gulf.svg)

- The letters are built like track: straight runs, 45-degree bends, flat ends, one line weight.
- The two Ts share a bar, as two branches share a line.
- **The colon is the puzzle.** The solid dot is the start, the ring is the destination. These are the same two marks the game uses on the map.
- `İzmir` uses the same construction at a lighter weight. Its dots are part of the letters.

### Files

| File | Use |
|---|---|
| `horizontal-*` | Primary lockup: site header, trailers, press |
| `wordmark-*` | Where the symbol already appears nearby |
| `stacked-*` | Steam capsules and narrow spaces |
| `symbol-*` | Avatars and loading, 48 px and up |
| `app-icon` | Launcher and social icon |
| `favicon` | 32 px and below; drawn without station rings |

`on-gulf` versions are for dark backgrounds. `on-light` versions are one colour, because yellow on a light ground is unreadable.

### Rules

- Clear space on every side equals the stem height of the `I` divided by two.
- Minimum width: 160 px horizontal, 110 px stacked. Below that, use the symbol.
- Do not recolour, outline, tilt, animate letters separately, or set the name in a font beside the symbol.
- Do not place the light version across the coastline. It sits fully on gulf.
- Do not combine it with operator logos (see [PRIVACY_LEGAL_AND_ATTRIBUTION.md](PRIVACY_LEGAL_AND_ATTRIBUTION.md)).

The SVGs use strokes. Convert strokes to outlines before sending them to print or engraving.

## 5. Colour story

| Colour | Value | Source |
|---|---|---|
| Plum | `#35173d` | The "wine-dark sea" of Homer, whom ancient Smyrna claimed as its own. Brand, menus and signature UI |
| Aegean petrol | `#123b40` / `#24545a` | The deep and shallow water of the gulf on the map |
| Olive leaf | `#cdd6bb` | The silver underside of an olive leaf |
| Limewash | `#f2f6e9` | Whitewashed Aegean walls |
| Daffodil | `#ffc629` | Nergis, the daffodil grown in Karaburun |

This avoids turquoise, flag red and sunset orange, which is where tourism branding goes.

**Daffodil belongs to the player.** It marks only their route, their choices, start and destination. It is never a decoration, a warning or a transport line. If something yellow is on screen, the player put it there or can act on it.

## 6. Voice

Turkish first, informal "sen", short sentences, verbs up front. State what happened and what to do next.

| Situation | Write | Not |
|---|---|---|
| Task | Bostanlı’dan Buca Toplu Konutları’na git | Yolculuğa hazır mısın?! |
| Invalid move | Hilal’den Şirinyer’e doğrudan hat yok. Önce Kemer’e geç. | Geçersiz işlem |
| Transfer limit passed | 4 aktarma yaptın, sınır 3. Bir adım geri al. | Başarısız oldun |
| Result | Bu verideki en düşük oyun maliyeti | En hızlı rota |

"Canlı", "resmî" and "en hızlı" stay out of all copy (D-007).

## 7. Steam capsule art direction

Art direction only: Steam release is outside the MVP. Source files are in [`design/capsule`](../design/capsule).

![Header capsule](../design/export/capsule-header-920x430.png)

**Concept: the route is the hero, the gulf holds the name.** One solved puzzle runs from Bostanlı across the water to Konak, then inland. The map is cropped close enough that lines become bold shapes, and no interface is shown.

| Asset | Size | Composition |
|---|---|---|
| Header | 920 × 430 | Name on the gulf at left, route enters from the top and turns right |
| Main | 1232 × 706 | Same scene with more of the south |
| Small | 462 × 174 | Two thirds name, one yellow line; must survive at 120 px wide |
| Vertical | 748 × 896 | Route above, plum name on the quiet land below |
| Library capsule | 600 × 900 | As vertical |
| Library header | 920 × 430 | Reuse the header capsule |
| Library hero | 3840 × 1240 | Map only, no words; the route crosses the centred 860 × 380 safe area |
| Library logo | 1280 × 720 | Stacked lockup, transparent |

Rules:

1. The name is always on one flat colour. No shadow or outline is used to rescue legibility.
2. One yellow route per image, with both ends visible where the crop allows.
3. Line weights grow as the capsule shrinks (1.35× on main, 2.2× on small). Never just scale the large one down.
4. No station names, badges, quotes or calls to action. Steam allows only artwork, the game name and an official subtitle on capsules, and no text at all on the library hero.
5. One set serves all languages, since the name is not translated.
6. Export as PNG, and recheck sizes before submission: these were read from the [Steamworks store asset](https://partner.steamgames.com/doc/store/assets/standard), [library asset](https://partner.steamgames.com/doc/store/assets/libraryassets) and [asset rules](https://partner.steamgames.com/doc/store/assets/rules) pages on 2026-12-20. The main and vertical sizes should be confirmed first.

## 8. Before public use

- Run a trademark and store search for "HATTI BUL". None has been done.
- Compare mode colours and the symbol with İzmir operator branding. They were chosen independently but not checked side by side.
- Complete the open-data licence review for stop positions used in artwork.
- Show OpenStreetMap attribution wherever the coastline appears in a product, and in store or site credits for artwork.
