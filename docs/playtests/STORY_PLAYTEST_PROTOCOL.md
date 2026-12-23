# Story playtest protocol (STORY-07)

**Question:** does a person and a reason make a journey more engaging than the same journey without them, without making the rule harder to understand?

**Status:** ready to run. No session has been held, and there are no results yet. The mode has been open to all players as a beta since 2026-12-24 (D-034), so ask at the end whether the tester had played it before, and note it.

This extends the [Beta Testing Protocol](../BETA_TESTING_PROTOCOL.md); its consent, privacy and severity rules apply here. The sample is a small convenience sample: report counts and quotes, never percentages of a population or statistical significance.

## Design

Every tester plays four journeys, two told as a story and two plain. Both versions have the same trip, rule, target time, map and score. The plain one has no person, portrait, time of day or outcome sentence. The journeys J1–J4 and their links are in [story-corpus.md](story-corpus.md#session-journeys).

Order and version rotate, so each journey is seen equally often in both versions, and each version comes first equally often. Give testers groups A, B, C, D in turn.

| Group | 1st | 2nd | 3rd | 4th |
|---|---|---|---|---|
| A | J1 story | J2 plain | J3 story | J4 plain |
| B | J2 story | J1 plain | J4 story | J3 plain |
| C | J3 plain | J4 story | J1 plain | J2 story |
| D | J4 plain | J3 story | J2 plain | J1 story |

Do not tell testers what is being compared until the end. Say "some tasks look a little different".

## Testers

12 to 20 people, in multiples of four, so that the groups stay equal.

- At least 4 who know İzmir's transport and at least 4 who do not.
- At least 40% on their own phone, with both iOS and Android.
- Notes carry only `S01`–`S20`, group, device type and "knows İzmir's transport: yes / no". No names, contact details, ages or recordings.

## Before the session

- Use the deployed site. The versions in "Hakkında ve Veri" and in the corpus must match; `make check` fails if the committed corpus is out of date.
- Open every link in a new private tab, so nothing is carried over from the task before.
- The tester first plays the intro ("İlk kez mi oynuyorsun?" on the home screen), so the four tasks do not measure learning the controls.

## Script (about 35 minutes)

| Min | Step |
|---|---|
| 0–5 | Consent, then the intro. Help freely here. |
| 5–25 | The four journeys. At the brief ask: **"Ne yapman gerekiyor?"** Then stay silent. If the tester is stuck for 60 seconds, help and count it. |
| after each | "Bu görevi bitirmeyi ne kadar istedin?" 1–5. "Ne yapman gerektiği ne kadar açıktı?" 1–5. |
| 25–30 | Open `?hikaye` on the home screen, start one story, and say: "İstediğin kadar devam edebilirsin, istediğin an bırakabilirsin." Count the stories they start by themselves, up to five minutes. |
| 30–35 | The questions below, then explain the comparison. |

### Questions

1. Bu yolculukları neden bitirmek istedin?
2. Karakter, rotanı planlama şeklini değiştirdi mi? Nasıl?
3. Bir tane daha oynar mıydın? Hangisinden: kişili mi, kişisiz mi?
4. Kendini tekrar eden bir şey fark ettin mi?
5. Bir kişi ya da cümle sana basmakalıp, yapay veya rahatsız edici geldi mi?
6. Portreler hakkında ne düşünüyorsun?
7. Metinler uzun muydu, kısa mıydı? Görevler kolay mıydı, zor muydu?
8. "İzmir'in Bir Günü" adı sana ne anlatıyor?

## What to record

Per journey, in the [results sheet](STORY_PLAYTEST_RESULTS.md):

| Measure | How |
|---|---|
| Understood the goal | At the brief, names the destination **and** the rule: yes / partly / no |
| First real choice | Seconds from "Başla" to the first move made with two or more options |
| Finished | Yes / gave up |
| Invalid route | "Rota geçersiz" on the first finish |
| Help | Hints used, plus times the moderator helped |
| Wanted to finish, clarity | The two 1–5 answers |

Per tester: stories started voluntarily, preferred version, and answers in their own words.

## Reading the results

Compare each tester's two story tasks with their own two plain tasks.

**Continue** (keep the mode open and consider expansions) when all of these hold:

- No open S1 or S2 issue, and no displayed rule that contradicts the game.
- More testers wanted to finish the story tasks more than the plain ones than the other way round.
- More testers prefer the story version for another round than the plain one.
- "Understood the goal: yes" and valid first finishes are no lower with stories, give or take two tasks in total.

**Revise and test again** when engagement improves but understanding drops, or when three or more testers name the same problem. Change what they named:

| Heard or seen | First thing to change |
|---|---|
| "Too long", or the rule was missed | Shorten briefs |
| "The same again" | Remove or merge the named templates |
| Generic, stereotyped or uncomfortable | Remove the sentence or persona entry, do not reword around it |
| Too hard, gave up | Prefer medium trips; see the difficulty mix in the corpus |
| The rule felt like a chore | Lower that rule's share |

**Hold** when testers show no preference or prefer the plain version. Record why; do not add content to fix it.

Whatever the outcome, record it as a decision in `docs/DECISIONS.md`. Nothing moves on to expansion features automatically.
