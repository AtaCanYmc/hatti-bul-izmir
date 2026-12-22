# İzmir'in Bir Günü: brief and result sketches (STORY-00)

Two compositions for the story brief and result. **The maintainer chose B, the travel pass (D-025).** Nothing here ships; the spec's "Art direction" section is the reference STORY-02 and STORY-05 build to.

- `story.html` is a static sketch: `?c=a` or `?c=b` picks the composition, `?s=brief` or `?s=result` the screen. It uses the game's own `../tokens.css`.
- The map behind it is a screenshot of the current build (`map-desktop.png`, `map-mobile.png`), so only the story layer is new.
- `shots/` holds desktop (1440×900) and phone (390×844) captures of all four screens.

What is real and what is not:

- **Interactive in the game:** buttons with a dashed outline (Başla, Başka hikâye, Yeni hikâye, Tekrar oyna, Ana Menü). Nothing in the sketch responds.
- **Placeholder:** the portrait. It is deliberately plain flat shapes; the real cast is STORY-02's work.
- **Illustrative:** the journey (Deniz, Bornova to Bostanlı via Alsancak). The stops exist in the dataset, but the trip was not generated or solved.

## A. Yolcu (the traveller's page)

The brief is one page with the portrait as a tall panel on sign blue, and the story set large beside it. The trip reads as three labelled lines: Nereden, Uğrayacak, Nereye. The result keeps the page; the panel turns olive and the person's reaction replaces the story. On phones the portrait shrinks to a cameo beside the name, above the story.

- **Story first.** The person is the largest thing on screen, which suits the mode's promise.
- **Covers the map.** The brief hides the middle of the map, where the trip happens. That is acceptable on a brief the player leaves with one tap, but it must not carry into planning.
- **Portrait load.** It needs the highest-quality portraits: the art is shown large on every brief.
- **Closest to:** the "restrained portrait illustration" direction in the proposal.

## B. Yolcu kartı (the travel pass)

The brief is a printed pass in the top-right corner, in the Peron and ticket language the game already uses. A small photo sits beside the name and story, and the trip is drawn as a line of stops: start, the stop to visit (terracotta ring), destination. On the result the band turns olive and a "BULUŞTU" stamp lands on the trip, with each stop annotated by the line used.

- **Map stays visible.** On desktop the pass sits in a corner, so the trip area stays open.
- **Fits the existing UI.** It reuses the ticket idea from D-022 and the stop-and-line drawing from the campaign strip.
- **Smaller portraits.** They are easier to make well and carry less weight, so the person matters less.
- **Stamp risk.** The stamp is the single game moment; overused, it becomes decoration. On phones it had to move clear of the text.
- **Closest to:** the "graphic printed transit cards" direction.

## Not sketched

**Editorial hand-drawn portraits.** Judging it needs real drawn samples; a placeholder would misrepresent it.

## Recommendation and outcome

Recommended B, for keeping the map visible and fitting the game's existing language. The maintainer chose B. A's large-portrait brief could return for a single moment, such as the first story of a session, only if STORY-07 shows players care about the characters, and only by a new decision.
