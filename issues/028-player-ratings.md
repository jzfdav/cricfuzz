# 028 · Use consistent player ratings across teams

**P0 · Fixed**

The earlier ODI XIs gave Bangladesh and England top-seven batting means of 89.1 and 89.6, with bowling means of 92.6 and 89.6. These inputs are estimates.

Define a reproducible format-specific rating methodology using player performance, sample size and role. Separate new-player defaults from measured figures.

[Research and simulation notes](research.md)

## Ratings update on 30 December 2026

Recalculated all 330 entries across ten teams and three formats. [Method and exceptions](../docs/07-ratings.md) describe 326 international records, four domestic substitutes and the treatment of missing opportunities. The [source table](../data/player-careers.csv) and [generator](../scripts/rate-players.py) reproduce the four numeric fields. Team identity, XIs, order, roles, bowling styles and engine rules stayed fixed.

## Bangladesh vs England

Each row covers 1,000 matches. Before uses the refreshed XIs from [033](033-seeded-validation.md) with provisional ratings. After uses the same XIs with career-based ratings. All 3,000 baseline rows reproduced exactly. Pitch, toss and first batting team matched across each seed pair. Mean runs cover the first innings only. Last pair measures the share of all legal deliveries faced with nine wickets down.

| Format | Ratings | BAN wins | ENG wins | Draws | Ties | Mean runs | Last pair |
|---|---|---:|---:|---:|---:|---:|---:|
| T20 | Before | 553 | 440 | 0 | 7 | 205.6 | 1.73% |
| T20 | After | 587 | 407 | 0 | 6 | 219.3 | 2.15% |
| ODI | Before | 634 | 363 | 0 | 3 | 288.7 | 2.68% |
| ODI | After | 480 | 508 | 0 | 12 | 239.6 | 2.63% |
| Test | Before | 444 | 316 | 238 | 2 | 346.8 | 12.63% |
| Test | After | 379 | 505 | 116 | 0 | 306.1 | 10.35% |

England gained 14.5 percentage points in ODIs and 18.9 in Tests. The ODI result is close. In Tests, 122 fewer draws account for much of the shift in the distribution. England lost 3.3 points in T20 and first-innings scoring rose by 13.7 runs.

| Updated format | Top seven batting BAN / ENG | Top seven aggression BAN / ENG | Top five bowling BAN / ENG | Same five economy BAN / ENG |
|---|---:|---:|---:|---:|
| T20 | 74.3 / 84.6 | 80.6 / 95.1 | 86.6 / 91.2 | 7.82 / 8.23 |
| ODI | 77.1 / 81.1 | 79.3 / 88.9 | 85.2 / 85.8 | 5.20 / 5.41 |
| Test | 79.0 / 83.1 | 62.7 / 74.3 | 83.8 / 90.0 | 3.30 / 3.30 |

The top five are eligible bowlers ranked by bowling skill. England leads both T20 skill measures, yet Bangladesh wins more often. Bangladesh has lower economy and England has higher aggression. These inputs changed together, so the result cannot identify either as the cause. Test economy values at or below 4.6 hit the same engine cap. [Issue 029](029-economy-weight.md) isolates economy next.

To repeat, pass the directory containing the pre-rating ban.json and eng.json files to `node scripts/compare-rosters.mjs 1000 before > ratings-comparison.csv`. The output labels are `before` and `working`. Seeds run from 1 through 1,000 in each format. The default Git revision 58a5946 predates the roster refresh and would also change selection.
