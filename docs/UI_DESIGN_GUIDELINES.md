# UI Design Guidelines

How the visual system becomes a playable interface. Screens, states and scope are defined in [UX_UI_DESIGN.md](UX_UI_DESIGN.md); this document says how they look and behave. Values come from [VISUAL_DESIGN_SYSTEM.md](VISUAL_DESIGN_SYSTEM.md).

## 1. Reference screen

![Main screen](../design/export/main-screen-1440x900.png)

Open [`design/reference/main-screen.html`](../design/reference/main-screen.html) in a browser. It is a static picture of the `planning` state, not application code: the buttons do nothing.

**The scene:** go from Bostanlı to Buca Toplu Konutları, use a ferry, make at most three transfers. The player has taken the ferry to Konak and the metro to Hilal, and can now continue to three stops. The network is illustrative.

## 2. Layout

```text
+-----------------+--------------------------------------+
| Brand           |                        Mode filters  |
| Task and rules  |                                      |
|-----------------|                                      |
| Rotan           |                 Map                  |
| (route so far)  |                                      |
|-----------------|                                      |
| Sıradaki durak  |                                      |
| Undo, finish    |                              Credits |
+-----------------+--------------------------------------+
```

- The panel is 372 px, fixed on the left, so it covers the open gulf and not the dense east of the network.
- It reads top to bottom in the order of play: what to do, what I did, what I can do, finish.
- The route list scrolls. Task, next stops and actions never leave the screen.
- Floating elements over the map are limited to filters and credits.
- Below 900 px the map moves on top and the panel follows. This is a fallback, not a mobile design.

## 3. What must stand out

| Order | Element | How |
|---:|---|---|
| 1 | Start and destination | Yellow marks, 20 px names |
| 2 | The player's route | Widest line on the map, the only yellow one |
| 3 | Next stops | Dashed yellow ring with a numbered key |
| 4 | The network | Mode colours at full strength |
| 5 | Districts, fabric | Low contrast, no outline |

If a new element competes with the first three, remove it or move it to the panel.

## 4. Lines as gameplay

- **Every line can be used.** A line that is drawn but not playable is shown at 35% opacity, or hidden.
- **The route replaces the line.** Yellow runs exactly along the track chosen, so the player sees the network being claimed.
- **The map and list are one control.** Stop 2 on the map, row 2 in "Sıradaki durak" and the `2` key do the same thing. Hovering or focusing one highlights the other.
- **The panel draws the route as a line too.** The list is the same yellow track, straightened.
- **Tap a stop to choose it.** There is no freehand drawing (D-010).

## 5. Stop states

| State | Mark |
|---|---|
| Normal | The mode's stop shape |
| Interchange | White circle, ink ring |
| Valid next | Dashed yellow ring in an ink casing, with a number |
| Focused | Adds a 3 px ink outline with a yellow edge |
| Visited | Ink dot on the yellow line |
| Transfer made | White circle on the yellow line |
| Current | Large solid yellow circle |
| Start | Solid yellow circle |
| Destination | Yellow ring |

Start and current look the same on purpose: at the beginning they are the same stop. The name and "buradasın" in the list tell them apart later.

## 6. Components

**Task.** One sentence at 30 px. Turkish place names need the right suffix (`Bostanlı’dan`, `Buca’ya`), so store reviewed forms or generate them with a tested helper. If neither exists, show start and destination on two labelled lines with no suffix. Never guess.

**Rules.** One line each, with an icon, the rule and its progress (`1 / 3`). Show three at most; whether more is too many is still an open question. When a rule breaks, the icon changes to a cross, the text turns red, and the sentence says what to undo.

**Next stop row.** Number, mode tag, stop name, then mode and "aktarma" if it costs a transfer. The player should know the price before choosing. With more than nine options, the list scrolls and only the first nine have keys.

**Actions.** "Geri al" and "Sıfırla" are outlined. "Rotayı bitir" is the one solid button. Until the destination is reached it stays focusable with `aria-disabled`, and a sentence says why. "Sıfırla" asks for confirmation once the route has two or more steps.

**Mode filters.** Toggles with tag and name. Off is an outline tag with struck-through text. A filter never hides part of the current route.

## 7. Keyboard

| Key | Action |
|---|---|
| `1` to `9` | Choose that next stop |
| `Tab`, `Enter` | Move through and choose |
| `Ctrl/Cmd + Z` | Geri al |
| `Enter` on "Rotayı bitir" | Submit |
| `+`, `-`, arrows | Zoom and pan when the map has focus |

A whole task must be solvable without touching the map. Announce each added stop and the transfer count in a polite live region.

## 8. Other screens

| Screen | Direction |
|---|---|
| Home | Full map with the gulf at left holding the stacked logo. Play, Günün Görevi and Serbest Yolculuk as a list on the gulf |
| Briefing | The map zooms to fit start and destination. The panel shows the task, rules, modes and "Başla" |
| Result | Same layout. The panel becomes the score breakdown; the player's route stays on the map |
| Comparison | Best known route as a thin ink line beside the player's yellow one, never yellow |
| Loading | The coastline alone, then lines |
| Error, no data | Say what is missing and offer one action. Keep the coastline visible |
| About and data | Plain lime page: sources, dataset date, limits, non-affiliation |

Results show the calculation, not praise. Estimated numbers carry "tahmini", balancing values "oyun maliyeti".

## 9. Not a navigation app

Reject a design if it has any of these:

- a search box as the main control
- location pins, a "you are here" dot for the real player, or a route in blue
- arrival times, live status or vehicle icons moving on the map
- white rounded cards floating over a grey street map
- operator logos or official signage

## 10. Review checklist

- [ ] Yellow is used only for the player.
- [ ] The screen works in greyscale.
- [ ] The gulf is visible and İzmir is recognisable without labels.
- [ ] The task can be finished with the keyboard alone.
- [ ] Every unavailable action explains itself.
- [ ] Turkish text is checked for `ı/i` and suffixes.
- [ ] English text 30% longer than Turkish still fits, and so does the reverse.
- [ ] No gradient, shadow, glass or rounded card has appeared.
- [ ] No copy implies live data or official status.
- [ ] Map credits are visible.
