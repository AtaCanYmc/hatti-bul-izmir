# İzmir'in Bir Günü — product specification (STORY-00)

**Status:** accepted direction and art direction (D-025). The screens are built and hidden behind `?hikaye` until the maintainer approves them (D-030). The full plan is [IZMIR_BIR_GUN.md](IZMIR_BIR_GUN.md); this page fixes what STORY-01 to STORY-05 build towards.

## What the mode is

An optional fifth way to play. Each journey hands the player one fictional person with a short, ordinary goal in İzmir. The goal is written so that it explains a rule the player must plan around. The route is still planned on the same map, with the same moves, scoring and mastery as every other mode.

It does not replace Free Journey, and it changes nothing in Campaign, Daily, Free Journey or Disruption: their seeds, fingerprints, unlocks and scores stay as they are.

## Who it is for

- **Players who finished the tutorial and want a reason to keep going.** A start and a destination alone did not hold several AI playtest personas; a person and a goal give the next trip a point.
- **İzmir residents.** The places are real stops; the people and errands are fiction.
- **Visitors and people new to the network.** A story states the rule in plain words before they plan.

Not for: players who want a timed or competitive mode. There is no countdown, leaderboard or failure by time.

## Player journey

| Step | What the player sees | What they do |
|---|---|---|
| Home | A fifth row, "İzmir'in Bir Günü", under the existing four | Pick it |
| Brief | Portrait, name, a time of day, one or two story sentences, then the trip: start, any stop to visit, destination, and each rule in plain words | Başla, or Başka hikâye for a different person and trip |
| Planning | The existing planning screen. The station sign and ticket stay; the story shrinks to one line naming the person and the rule still open ("Deniz · Alsancak'a uğramadın") | Plan as in any mode |
| Result | The existing result: score, mastery, best route. Above it, the person's reaction to what actually happened | Yeni hikâye, Tekrar oyna, or Ana Menü |

Retry (Tekrar oyna) replays the same person and trip. Yeni hikâye makes a new one. Undo and reset never change the person or the trip.

## Objective vocabulary

Only rules the solver and validator already support. A story may not promise anything else.

| Story says | Rule | Engine field | Kind |
|---|---|---|---|
| "… ulaşmak istiyor" | Reach the destination | the challenge's destination | Hard |
| "Önce X'e uğrayacak" | Visit a stop on the way | `requiredStopIds` | Hard |
| "X bugün kapalı" | Do not use a closed stop | `forbiddenStopIds` | Hard |
| "En fazla N aktarma" | Transfer limit | `maxTransfers` | Hard |
| "Yorgun, az aktarma ister" | Fewer transfers is better | existing mastery (Pareto) | Soft |
| "Acelesi var" | Faster is better | existing mastery (Pareto) | Soft |

Hard rules show as a rule on the brief and on the ticket, and the result says when one was broken. Soft preferences are labelled "Tercih: … (zorunlu değil)" and never turn a valid route into a failure. Mastery and scoring are unchanged (S-D03).

Allowed modes ("Sadece metro ve vapur") was planned and dropped: on this network the rule never changes the best route (D-029).

Not allowed in a story until a separate decision adds the rule: deadlines in clock time, "must use the ferry" (no required-mode rule exists), fares, walking distance, step-free access, crowding.

## Copy rules

- **Fiction is labelled fiction.** People, errands and reactions are invented. Stops, lines and minutes are the game's data. The brief never names an employer, school, shop, address or event.
- **Time of day is scene-setting only** (S-D04): "Akşam, iş çıkışı" sets a mood. It never implies a timetable or that the person was late or on time.
- **The reaction follows the actual result.** A valid route gets a relieved or pleased reaction; a broken hard rule gets a concerned one that names the rule. It is never congratulatory when a hard rule failed.
- **No answers.** The story never hints at the best route.
- **Turkish first.** Names and suffixes go through templates that handle Turkish vowel harmony and apostrophes ("Alsancak'a", "Bostanlı'da"), not string concatenation.
- **Appearance says nothing about the person.** Job, interests and preferences are drawn independently of portrait features.

Examples, illustrative only (not pinned content):

| Situation | Brief | Valid result | Broken hard rule |
|---|---|---|---|
| Errand on the way | "Deniz akşam Bostanlı'da bir arkadaşıyla buluşacak. Önce Alsancak'a uğrayıp ödünç verdiği kitabı geri almak istiyor." | "Kitabı aldı, vapurla karşıya geçti." | "Alsancak'a uğramadı; kitap bir dahaki sefere." |
| Closed stop | "Ozan her sabah Hilal'den biniyor. Bugün Hilal kapalı, başka bir yol bulmalı." | "Ozan yeni bir yol buldu." | "Kapalı durağa gidilemez; rota geçersiz." |
| Tired, soft preference | "Ece uzun bir günden sonra eve dönüyor; ne kadar az aktarma, o kadar iyi." | "Tek aktarmayla eve vardı." | (soft only; no failure) |

## Decisions recorded for this mode (D-025)

S-D01 to S-D10 are accepted with the proposal's recommended defaults. For S-D02's art direction the maintainer chose the travel pass (below). The cast is used only in this mode.

## Art direction: the travel pass

Chosen by the maintainer (D-025) from the two sketches in `design/story-concepts/`: **B, Yolcu kartı.**

- **Brief:** a printed pass in the panel beside the map (D-030; the sketch had it over a corner), so the trip area stays visible. The sign-blue band names it and the time of day. A small portrait photo sits beside the name and story. The trip is drawn as stops on a line: the start, the stop to visit (terracotta ring), the destination (terracotta dot).
- **Result:** the band turns olive. On a valid route, one stamp lands on the trip ("BULUŞTU" when the story is about meeting someone, otherwise "VARDI"; D-030), and each stop is annotated with the line taken. A broken hard rule gets no stamp and names the rule instead.
- **Phones:** the pass becomes a sheet under the map, which stays visible above it; the stamp sits on the trip, clear of the text.
- **Portraits:** small and flat, made from original SVG parts for a photo frame about 84–112 px wide. STORY-02 designs for that size, not for a large portrait page.
- **Restraint:** the stamp is the pass's only game moment. No badges, ribbons or extra stamps.

Not chosen: A, the large-portrait traveller page, which covers the middle of the map and needs larger art. Editorial hand-drawn portraits were not sketched.

## Open questions for later phases

- Settled in STORY-06 (D-031): a valid story counts for journal totals and existing achievements, never for the campaign or the daily task.
- Name: "İzmir'in Bir Günü" is the working name; STORY-07 playtests it ([protocol](../playtests/STORY_PLAYTEST_PROTOCOL.md)).
