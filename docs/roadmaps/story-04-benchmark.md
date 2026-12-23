# STORY-04 journey benchmark

Written by `make story-benchmark`; do not edit. Full numbers are in the JSON next to this file.

## Seeds `story-04-fixed-*`, 1000 per rule family

Fingerprint `28228e9dcd0a4b5d`. In the mix players get, seeds 0 to 999 give 1000 journeys, 961 of them distinct.

| Family | Solved | Valid | Rule agrees | Rule matters | Choice points (min / mean) | Viable (min / mean) | Dead-end options | Stop-distinct routes | Transfers | Minutes | Unique | p95 ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| closed-stop | 1000/1000 | 1000 | 1000 | 1000 | 2 / 5.3 | 1 / 2.6 | 38% | 1.9 | 2.2 | 40 | 98.9% | 9.5 |
| faster | 1000/1000 | 1000 | 1000 | soft | 2 / 4.6 | 1 / 3.0 | 29% | 1.8 | 2.1 | 28 | 78.6% | 11.1 |
| fewer-transfers | 1000/1000 | 1000 | 1000 | soft | 2 / 4.7 | 1 / 3.0 | 29% | 1.7 | 2.2 | 28 | 81.8% | 11.2 |
| transfer-limit | 998/1000 | 998 | 998 | 998 | 2 / 4.7 | 1 / 1.3 | 53% | 2.1 | 1.3 | 37 | 68.7% | 12.5 |
| visit-stop | 1000/1000 | 1000 | 1000 | 1000 | 2 / 6.6 | 1 / 2.9 | 41% | 1.5 | 2.7 | 50 | 98.1% | 17.5 |

## Seeds `story-04-unseen-*`, 1000 per rule family

Fingerprint `13ca1abf890cd26f`. In the mix players get, seeds 0 to 999 give 999 journeys, 954 of them distinct.

| Family | Solved | Valid | Rule agrees | Rule matters | Choice points (min / mean) | Viable (min / mean) | Dead-end options | Stop-distinct routes | Transfers | Minutes | Unique | p95 ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| closed-stop | 1000/1000 | 1000 | 1000 | 1000 | 2 / 5.3 | 1 / 2.6 | 37% | 2.0 | 2.2 | 41 | 98.5% | 9.1 |
| faster | 1000/1000 | 1000 | 1000 | soft | 2 / 4.7 | 1 / 3.1 | 29% | 1.7 | 2.2 | 28 | 80.9% | 11.4 |
| fewer-transfers | 1000/1000 | 1000 | 1000 | soft | 2 / 4.6 | 1 / 3.0 | 29% | 1.7 | 2.1 | 28 | 82.8% | 10.2 |
| transfer-limit | 998/1000 | 998 | 998 | 998 | 2 / 4.8 | 1 / 1.3 | 53% | 2.2 | 1.3 | 37 | 68.8% | 12.7 |
| visit-stop | 1000/1000 | 1000 | 1000 | 1000 | 2 / 6.4 | 1 / 2.8 | 40% | 1.5 | 2.6 | 50 | 98.2% | 17.3 |
