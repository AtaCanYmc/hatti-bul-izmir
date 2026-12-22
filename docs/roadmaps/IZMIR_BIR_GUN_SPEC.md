# İzmir'in Bir Günü — product specification (STORY-00)

**Status:** accepted direction (D-025); art direction still open. Nothing here is implemented. The full plan is [IZMIR_BIR_GUN.md](IZMIR_BIR_GUN.md); this page fixes what STORY-01 to STORY-05 build towards.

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
| "Sadece metro ve vapur" | Allowed modes | `allowedModes` | Hard |
| "Yorgun, az aktarma ister" | Fewer transfers is better | existing mastery (Pareto) | Soft |
| "Acelesi var" | Faster is better | existing mastery (Pareto) | Soft |

Hard rules show as a rule on the brief and on the ticket, and the result says when one was broken. Soft preferences are labelled "Tercih: … (zorunlu değil)" and never turn a valid route into a failure. Mastery and scoring are unchanged (S-D03).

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

S-D01 to S-D10 are accepted with the proposal's recommended defaults, except S-D02's art direction, which waits for the maintainer to pick one of the sketches in `design/story-concepts/`. The cast is used only in this mode.

## Art direction (open)

The proposal names three directions. Two are sketched over the real map in `design/story-concepts/` (see its README):

- **A. Yolcu, the traveller's page:** restrained portrait illustration, large, on the brief and the result.
- **B. Yolcu kartı, the travel pass:** a printed pass with a small portrait, and the trip as stops on a line, in the Peron and ticket language the game already uses.

The third, editorial hand-drawn portraits, is not sketched: it needs an illustrator's hand to judge, and a placeholder would misrepresent it.

## Open questions for later phases

- Whether a story counts as "a journey" for existing achievements (default from S-D05: journal totals yes, daily and campaign credit no). Settled in STORY-06.
- Name: "İzmir'in Bir Günü" is the working name; STORY-07 playtests it.
