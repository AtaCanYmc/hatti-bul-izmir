# UI Design Guidelines

How the game's screens look and behave today. Colours, type and components are defined in [VISUAL_DESIGN_SYSTEM.md](VISUAL_DESIGN_SYSTEM.md) (Peron, D-022); what each screen is for is in [UX_UI_DESIGN.md](UX_UI_DESIGN.md).

## 1. Planning screen

![Planning screen: a station sign, a ticket and a departures board in the left panel, and the İzmir map with blue options and a yellow route on the right](media/planning-desktop.jpg)

The panel is 400 px wide on the left. It reads from top to bottom in the order of play:

1. **Platform strip:** menu button, mode name, and the task's date or number.
2. **Station sign:** where you are, the lines that leave from here, and the destination.
3. **Ticket:** the trip, the time so far and one punch hole per allowed transfer.
4. **Sıradaki durak:** the departures board, one row per move.
5. **Rotan:** the route so far as a yellow strip.
6. **Actions:** Geri al, Sıfırla, İpucu and Rotayı bitir.

The map fills the rest. Only stop labels, line filters, the sound button, zoom and credits sit on it.

## 2. What must stand out

| Order | Element | How |
|---:|---|---|
| 1 | Where you are | Station sign in the panel, yellow mark on the map |
| 2 | The destination | Terracotta, on the sign and the map |
| 3 | The moves you can make | Sign blue, on the board and the map |
| 4 | Your route | The only yellow line |
| 5 | The network | Mode colours, with their own line patterns |
| 6 | Districts and coast | Low contrast |

If something new competes with the first four, move it to the panel or remove it.

## 3. Map and board are one control

- Option 2 on the map, row 2 on the board and the `2` key do the same thing. Hovering or focusing one marks the other.
- A row shows the line bullet, or a walking figure for a transfer; the stop; the line and number of stops; the time; and its key. The key is hidden on touch screens.
- "aktarma" marks a move that costs a transfer, before the player chooses it.
- A stretch with no choice is ridden in one move (D-016).
- A closed stop is struck through and labelled "kapalı". Choosing it explains why it is refused.
- A line filter never hides the current route.

## 4. Actions

- **Rotayı bitir** is the main button. Before the destination it stays focusable with `aria-disabled` and says why it is unavailable.
- **Geri al** and **Sıfırla** affect only the planning points (D-021).
- **İpucu (n/3)** shows how many hints were used.
- Every unavailable action explains itself, on screen and to screen readers.

## 5. Phones and small windows

- At 900 px and below, the map sits on top at 42% of the height, never under 220 px, and the panel scrolls below it.
- The line filters fold into one **Hatlar** button.
- Touch targets are at least 44 × 44 px.
- When labels cannot all fit, they cover each other before they cover a button.

## 6. Keyboard and screen readers

| Key | Action |
|---|---|
| `1`–`9` | Choose that move |
| `Ctrl`/`Cmd` + `Z` | Geri al |
| `Esc` | Open or close the pause menu |
| `Tab`, `Enter` | Move and choose |

- Every task can be finished without the map.
- Focus moves to the new screen's heading. Dialogs hold focus and return it when closed.
- Moves, refusals, hints and results are announced.

## 7. Other screens

| Screen | Composition |
|---|---|
| Home | Name sign and the ways to play as a departures board |
| Briefing | The task as a ticket; the stub carries the mastery rule |
| Results | Olive arrival sign, or terracotta if invalid; score and stamp on the ticket; score rows; your route against the best |
| Seferberlik | Each chapter is a line and each level a station on it |
| Yolculuk Günlüğü | Totals, a count per line, achievements as stamps |

Results show the calculation, not only praise. The best route is a thin ink line beside the player's yellow one.

## 8. Not a navigation app

Reject a design that has:

- a search box as the main control
- location pins, or a dot for the player's real position
- live times or moving vehicles
- operator logos or copies of official signage

## 9. Review checklist

- [ ] Yellow is used only for the player.
- [ ] The screen still reads in greyscale.
- [ ] The task can be finished with the keyboard alone.
- [ ] Every unavailable action explains itself.
- [ ] Turkish text is checked for `ı`/`i` and suffixes.
- [ ] No copy implies live data or official status.
- [ ] Map credits are visible.
- [ ] Nothing scrolls sideways at 360 px.
