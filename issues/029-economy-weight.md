# 029 · Measure the effect of bowling economy

**P1 · Fixed · Economy recalibrated**

The previous ODI frontlines averaged 5.46 and 6.70 economy. Economy affects both dot and boundary weights. The resulting weight ratio was about 1.38 before normalization.

Vary economy alone with fixed seeds and compare scoring and dismissal rates before modifying the weights.

[Research and simulation notes](research.md)

## Controlled comparison on 30 December 2026

Run `node scripts/compare-rosters.mjs 1000 --economy > economy-comparison.csv` using the [028 ratings](028-player-ratings.md). The [runner](../scripts/compare-rosters.mjs) varies only match-local economy after warm-ups. No changes to saved ratings, engine weights or ICC modifiers.

Each scenario uses seeds 1–1,000 per format. All 3,000 working rows reproduced the previous comparison exactly across shared fields. Pitch, toss and batting order matched within every seed group. All 150 rows for seeds 1–10 reproduced on a second run. Delivery sequences can diverge after outcomes change.

The center is the midpoint of the two rounded top-five economy means in 028, fixed at 8.025 for T20, 5.305 for ODI and 3.30 for Tests. Lower economy favors the bowling team.

- Working preserves each player's post-warm-up economy.
- Half moves each player halfway toward the center, including any economy boost.
- Equal assigns the center to every player.
- BAN lower and ENG lower set every player on the indicated side 0.25 below center and the other side 0.25 above. These two scenarios isolate the direction of the same 0.50 gap. Equal and half also change within-team variation.

## Results

Each row covers 1,000 matches. The Test row applies independently to each of the five scenarios. Mean first is the average first-innings score. Runs per over and wickets per 100 legal balls use all innings, dividing aggregate runs × 6 and dismissals × 100 by aggregate legal balls.

| Format | Economy | BAN wins | ENG wins | Draws | Ties | Mean first | Runs/over | Wickets/100 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| T20 | Working | 587 | 407 | 0 | 6 | 219.3 | 11.36 | 6.23 |
| T20 | Half | 447 | 547 | 0 | 6 | 223.6 | 11.63 | 6.23 |
| T20 | Equal | 328 | 665 | 0 | 7 | 231.7 | 12.08 | 6.22 |
| T20 | BAN lower | 641 | 351 | 0 | 8 | 233.4 | 12.17 | 6.20 |
| T20 | ENG lower | 123 | 873 | 0 | 4 | 233.5 | 12.01 | 6.17 |
| ODI | Working | 480 | 508 | 0 | 12 | 239.6 | 4.92 | 2.84 |
| ODI | Half | 448 | 543 | 0 | 9 | 236.9 | 4.88 | 2.81 |
| ODI | Equal | 412 | 580 | 0 | 8 | 239.1 | 4.90 | 2.83 |
| ODI | BAN lower | 535 | 455 | 0 | 10 | 238.3 | 4.90 | 2.84 |
| ODI | ENG lower | 290 | 703 | 0 | 7 | 238.1 | 4.90 | 2.81 |
| Test | All five | 379 | 505 | 116 | 0 | 306.1 | 3.08 | 1.67 |

## Interpretation

Reversing the 0.50 economy gap shifted England's win rate by 52.2 percentage points in T20 and 24.8 in ODIs. The T20 first-innings mean barely changed between those two scenarios, yet Bangladesh's mean when batting first fell from 243.4 to 205.0 and England's rose from 223.5 to 261.5. Aggregate dismissal rates varied by at most 0.06 wickets per 100 legal balls within each format.

[SimulationEngine](../src/engine/SimulationEngine.ts) multiplies dot weight by `f = clamp((10 − economy) / 3, 0.4, 1.8)` and divides boundary weights by f. Thus boundary-to-dot odds scale as 1/f². At T20 inputs 7.775 and 8.275 the higher economy gives about 1.66 times the boundary-to-dot odds with other inputs fixed. Wicket weight is unchanged directly, but normalization can change its probability. All eligible Test inputs here are below 4.6, giving the same maximum factor. All 1,000 Test scorelines and results reproduced across all scenarios.

## Initial decision

Economy can reverse the T20 favorite in this matchup. Halving deviations raised England's T20 win rate by 14.0 points but also raised mean first-innings scoring by 4.3 runs. A single matchup cannot establish the right strength. Keep this as a measurement baseline. Next test a gentler response around a separate center for each format, checking scoring and dismissals against observed matches across multiple teams before adoption. Evaluate [ICC adjustments](035-icc-team-strength.md) independently.

## Recalibration and all-team comparison

The [new economy factor](../src/engine/Economy.ts) uses a format-specific reference and anchor. The reference is six times total runs conceded divided by total legal balls bowled across international records in the [career snapshot](../data/player-careers.csv). Domestic substitutes are excluded. Missing, nonpositive or nonfinite inputs use the anchor.

| Format | Reference economy | Anchor |
|---|---:|---:|
| T20 | 7.76 | 1.00 |
| ODI | 5.21 | 1.37 |
| Test | 3.19 | 1.53 |

The factor is `anchor × sqrt(clamp(reference / economy, 0.64, 1.5625))`. Dot weights multiply by the factor and boundary weights divide by it. This makes boundary-to-dot odds proportional to economy within the bounds. The multiplier stays between 0.8 and 1.25 times the anchor. Typical Test bowlers now have distinct effects. Normalization still affects dismissals indirectly. No player ratings, wicket weights or ICC modifiers changed.

We selected anchors using scoring rates and first-innings scores in pilot runs across all pairs with seeds 2001–2040. The comparison below uses fresh seeds 1–1000. The anchors account for the engine's existing base and phase weights. They are model choices, not measured player statistics.

### Comparison with observed scoring

The reference comes from [Cricsheet men's international archives](https://cricsheet.org/downloads/) in the December 2026 snapshot. We used matches dated 2023–2026 between roster countries with at least two innings, excluding no-results, matches with a recorded result method such as DLS, and super overs. Afghanistan was missing from these archives. The 197 T20Is, 159 ODIs and 106 Tests represent the available schedule, while the simulation weights all 45 pairings equally. These observations informed calibration and are not an independent validation set.

| Format | Sample | Mean first innings | Runs/over | Wickets/100 legal balls |
|---|---|---:|---:|---:|
| T20 | Previous | 225.48 | 11.63 | 6.01 |
| T20 | Revised | 175.06 | 8.97 | 6.13 |
| T20 | Observed | 176.54 | 8.79 | 5.91 |
| ODI | Previous | 244.09 | 4.99 | 2.77 |
| ODI | Revised | 268.01 | 5.54 | 2.87 |
| ODI | Observed | 263.62 | 5.65 | 2.96 |
| Test | Previous | 326.70 | 3.08 | 1.57 |
| Test | Revised | 343.19 | 3.56 | 1.72 |
| Test | Observed | 321.95 | 3.59 | 1.91 |

Runs per over moved closer to the reference in every format. Test dismissals still occur too slowly relative to the observed sample. Mean Test first innings moved further above the reference. Draws fell from 8,770 to 3,989 of 45,000 Tests (19.5% to 8.9%, compared with 14 of 106 observed, 13.2%). T20 dismissals moved slightly further above the reference. Investigate wicket frequency and Test duration separately before using these results to infer team strength.

### Sensitivity and results

Reversing the 0.50 economy gap in the original Bangladesh–England experiment produced these changes in England's win rate. Each endpoint uses 1,000 matches.

| Format | Previous swing | Revised, BAN lower | Revised, ENG lower | Revised swing |
|---|---:|---:|---:|---:|
| T20 | 52.2 pp | 64.3% | 69.2% | 4.9 pp |
| ODI | 24.8 pp | 51.4% | 60.8% | 9.4 pp |
| Test | 0.0 pp | 54.4% | 59.3% | 4.9 pp |

With actual player inputs, England's win rate against Bangladesh changed from 40.7% to 63.6% in T20, 50.8% to 53.0% in ODIs and 50.5% to 56.6% in Tests. The [full comparison](029-economy-pairings.csv) lists all 45 pairings per format. Wins A and B follow the listed team order. These are simulated outcomes under the revised scoring model.

### Reproduction

Run `node scripts/compare-rosters.mjs 1000 --league > league.csv` and `node scripts/compare-rosters.mjs 1000 --economy > sensitivity.csv` per engine version. For the previous version use the SimulationEngine.ts from 58a5946 in a separate copy with the same 028 rosters and current scripts. The optional first seed after --league allows disjoint batches. Match rows by format, pairing and seed.

Each version played 135,000 league matches. Pitch, toss and first batting side matched for every before/after pair. The Bangladesh–England league rows of each version also matched its working sensitivity rows across all recorded fields except the scenario label. Each sensitivity suite covers 15,000 matches, including those 3,000 overlapping baseline cases.
