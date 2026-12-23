# UX and Screen Flow

What each screen is for and the rules every interaction follows. How it looks is in [UI_DESIGN_GUIDELINES.md](UI_DESIGN_GUIDELINES.md); the values are in [VISUAL_DESIGN_SYSTEM.md](VISUAL_DESIGN_SYSTEM.md).

## 1. Direction

Real İzmir geography with a clean transit layer on top. The coast and districts keep the city recognisable, and the network is drawn clearly enough to read as a puzzle.

## 2. Flow

Home → Briefing → Planning → Results, then replay, the next task or home.

| Screen | The player should learn |
|---|---|
| Home | What there is to play, and today's task |
| Briefing | Start, destination, target time, transfer limit, closed stops, how mastery is earned |
| Planning | Where they are, every way onward and what it costs |
| Results | Whether the route is valid, why it scored what it did, and how it compares with the best route |

Four dialogs open over these: Seferberlik (campaign), Yolculuk Günlüğü (journal), the pause menu, and Hakkında ve Veri (sources and limits).

**Known gap:** some tasks require passing a stop on the way. The briefing and planning screens do not name it, except in story mode; the player learns of it only when the route is refused.

## 3. Interaction rules

- A move is chosen on the map, in the list or with a number key. All three are equal.
- Only real choices are asked for; forced stretches are ridden in one move.
- The cost of a move is visible before it is made.
- Undo is always available. A refused route can be edited and submitted again.
- Nothing essential depends on hover.
- The browser's Back button opens the pause menu during a route instead of leaving it.
- A reload in the same tab restores an unfinished route.

## 4. First-time player

A new player is offered a short intro tour: one real puzzle with a metro ride, a transfer and a tram. It explains the marks, is optional and can be replayed. It does not count in the journal (D-018).

## 5. Accessibility

- WCAG 2.1 AA, checked with axe on every pull request.
- Every mode has a letter and a line pattern as well as a colour.
- The route is always available as text.
- `prefers-reduced-motion` turns off animation.
- One button turns all sound off.
- Without WebGL the map is replaced by a notice and the game stays playable from the panel.

## 6. Devices

The layout is tested at six sizes from 360×640 to 1920×1080, with touch emulation for Pixel 7 and iPhone 13. Emulation is not a real phone: record device testing in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

## 7. Copy

- Natural Turkish, no developer terms.
- Times are estimates and carry "~".
- Do not say "live", "real-time", "official" or "fastest".
- Say why a route is invalid, and which stop or rule caused it.
- Never suggest a link to a public institution.
