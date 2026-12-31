# 035 · Evaluate ICC team ratings as a match modifier

**P2 · Evaluated · All formats enabled · After [029](029-economy-weight.md)**

[Issue 028](028-player-ratings.md) gave England a 40.7% T20 win rate against Bangladesh, despite higher average batting and bowling skill. The [December ICC snapshot](research.md) provides an independent comparison. The gap motivates investigation and does not set a target win rate.

## Experiment

Store dated ICC men's team rating points and source URLs for all ten teams separately for [T20I](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/t20i), [ODI](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/odi) and [Test](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/test). Use the latest snapshot available before the match and keep it available offline. Use points because adjacent ranks can have very different gaps.

For each side, try `clamp(k × (own rating − opponent rating) / (own rating + opponent rating), −0.05, 0.05)`. Start with k = 0.4. Apply one multiplier of 1 + modifier to batting and bowling skill on match-local copies only. Leave aggression, economy, fielding and saved player attributes unchanged. Skip the adjustment for both teams when either rating is missing or invalid.

## Acceptance checks

- Test equal ratings, missing data, format selection, sign reversal, the cap, and repeated matches without cumulative boosts.
- Compare k = 0, 0.2 and 0.4 under identical seeds and conditions for all 45 pairings × three formats × 1,000 seeds (135,000 matches per setting).
- Report scoring, dismissals, draws, ties and upset rates by format and rating gap. Check evenly matched teams and rotated XIs. Evaluate predictions against held-out results using only pre-match data.
- Track calibration separately for each format. Career ratings already reflect some of the same evidence. Check for double counting and excessive suppression of upsets.

## Updated decision on 31 December 2026

On 30 December, only T20 was enabled. After issue 032, enable k = 0.2 for ODIs and Tests and retain k = 0.4 for T20. The lower tested weight limits the impact on upsets. Only T20 improved the historical prediction score consistently across teams. ODI and Test activation reflects a simulation preference with a calibration tradeoff. The original experiments below predate this change. Run `python3 scripts/venue-matchups.py` after changing weights to refresh all team files. The [match setup](../src/engine/MatchSetupService.ts) scales batting and bowling on fresh copies. [TeamStrength](../src/engine/TeamStrength.ts) checks dates and missing inputs and caps the adjustment. The [offline snapshot](../src/data/icc-ratings.json) needs a manual refresh when new rankings are adopted. Retain the ranking dates and verify coverage on each update.

| Team | [T20I, 27 Dec](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/t20i) | [ODI, 20 Dec](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/odi) | [Test, 1 Dec](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/test) |
|---|---:|---:|---:|
| Afghanistan | 220 | 94 | Unranked |
| Australia | 260 | 100 | 122 |
| Bangladesh | 222 | 79 | 72 |
| England | 269 | 95 | 102 |
| India | 267 | 116 | 105 |
| Ireland | 205 | 44 | Unranked |
| New Zealand | 248 | 107 | 106 |
| Sri Lanka | 220 | 94 | 70 |
| West Indies | 236 | 79 | 78 |
| Zimbabwe | 200 | 63 | 21 |

### Current XIs

Run `node scripts/compare-rosters.mjs 1000 --league 1 0.4 > league.csv` with final argument 0, 0.2 or 0.4. Omit that argument to use the app defaults. Each run uses all 45 pairings per format with seeds 1–1,000. The three experiments cover 405,000 matches. Pitch, toss and first batting side matched for each seed and pairing. All 135,000 k = 0 rows reproduced issue 029. Equal ratings and missing ratings produced identical results at all strengths, including all 17 Test pairings involving Ireland or Afghanistan.

Upset rate counts lower-rated wins over all matches with unequal known ratings, including draws and ties in the denominator. Scoring and result counts include all 45,000 matches per row. Wickets are per 100 legal balls.

| Format | k | Upset rate | Mean first | Runs/over | Wickets | Draws | Ties |
|---|---:|---:|---:|---:|---:|---:|---:|
| T20 | 0 | 44.95% | 175.06 | 8.969 | 6.131 | 0 | 519 |
| T20 | 0.2 | 41.33% | 174.95 | 8.968 | 6.121 | 0 | 520 |
| T20 | 0.4 | 38.26% | 175.00 | 8.968 | 6.130 | 0 | 458 |
| ODI | 0 | 41.74% | 268.01 | 5.535 | 2.870 | 0 | 294 |
| ODI | 0.2 | 32.12% | 268.50 | 5.536 | 2.870 | 0 | 264 |
| ODI | 0.4 | 28.47% | 268.39 | 5.529 | 2.871 | 0 | 264 |
| Test | 0 | 40.42% | 343.19 | 3.556 | 1.717 | 3,989 | 58 |
| Test | 0.2 | 26.51% | 344.38 | 3.555 | 1.719 | 3,701 | 58 |
| Test | 0.4 | 23.40% | 344.99 | 3.556 | 1.720 | 3,596 | 55 |

In T20, gaps of 1–10 points moved from 49.05% to 47.90% upsets. Gaps of 31 or more moved from 41.98% to 31.51%. England's T20 win rate against Bangladesh rose from 63.6% to 74.2%. India's against Australia rose from 47.6% to 50.6%. The large drops for ODIs and Tests warrant particular caution. See [all pairings](../docs/035-icc-pairings.csv) and [breakdown by absolute rating gap](../docs/035-icc-summary.csv).

### Historical check

The December career totals include past results. To avoid using them to predict those same results, we froze [ICC ratings on 4 May 2022](https://www.icc-cricket.com/media-releases/australia-consolidate-top-position-in-tests-after-annual-update) and reconstructed player totals from [Cricsheet](https://cricsheet.org/downloads/) matches completed before that date. Each team used its latest available eleven-player lineup per format at that cutoff, ordered by historical mean batting position. The five most frequent bowlers by legal balls per game were designated bowling options. We used pace as a common style and assigned the first remaining batter as keeper. The issue 028 formula used role pools from these historical squads.

We scored 98 subsequent matches through December 2022 among rated teams with available data, excluding no-results, matches with an explicit result method and matches with fewer than two innings. Afghanistan was absent. We simulated 1,000 matches per setting for each of 45 distinct format and pairing combinations. A pairing's probabilities are reused for repeated fixtures. The multiclass Brier score sums squared errors across wins by each side, draw and tie, then averages over fixtures. Lower is better.

| Format | Fixtures | k = 0 | k = 0.2 | k = 0.4 |
|---|---:|---:|---:|---:|
| T20 | 50 | 0.4751 | 0.4414 | 0.4234 |
| ODI | 34 | 0.4643 | 0.4791 | 0.4985 |
| Test | 14 | 0.4956 | 0.5226 | 0.5902 |
| All | 98 | 0.4743 | 0.4661 | 0.4733 |

T20 scores improved at k = 0.4 for fixtures involving each of the nine teams. The higher-rated side won 38 of 50 T20s, against a mean estimated win probability of 53.6% without adjustment and 59.6% at k = 0.4. The remaining gap, fixed lineups, estimated roles, venue differences and small samples limit generalization. This is a retrospective comparison used to select settings. The common economy model was calibrated on later seasons. Check future fixtures independently before extending the modifier. See [fixture probabilities and scores](../docs/035-icc-holdout.csv).

[Issue 036](036-icc-calibration.md) extends this evaluation to five weights, host-specific comparisons and six dated squad snapshots.
