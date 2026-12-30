# 033 · Validate the model with seeded series

**P2 · Fixed**

Bangladesh won 10 of 15 matches across randomly selected pitches. Five matches per format cannot establish systematic bias.

Run reproducible simulations per format, tracking pitch, toss, results, totals and last-wicket survival. Compare against the prior rosters without hardcoding expected win rates.

[Research and simulation notes](research.md)

## 30 December 2026 baseline

Run `node scripts/compare-rosters.mjs 1000 58a5946 > comparison.csv` from the project root. The [comparison script](../scripts/compare-rosters.mjs) uses the working engine for both selections and reads the old XIs from Git. The repository must include the baseline commit. Reproduce this table with the roster snapshot in [issue 027](027-rosters.md) and the engine at `58a5946`.

Each row below covers 1,000 matches. The two sides use the same game rules. For each seed, pitch, toss and first batting team matched across the two roster versions. Later random draws can diverge after different outcomes. All 60 matches for seeds 1–10 reproduced exactly on a second run.

| Format | XIs | Bangladesh wins | England wins | Draws | Ties | Legal balls faced by last pair |
|---|---|---:|---:|---:|---:|---:|
| T20 | Previous | 652 | 341 | 0 | 7 | 1.65% |
| T20 | Refreshed | 553 | 440 | 0 | 7 | 1.73% |
| ODI | Previous | 851 | 148 | 0 | 1 | 2.77% |
| ODI | Refreshed | 634 | 363 | 0 | 3 | 2.68% |
| Test | Previous | 541 | 301 | 158 | 0 | 13.18% |
| Test | Refreshed | 444 | 316 | 238 | 2 | 12.63% |

The largest change was England’s ODI win rate, up 21.5 percentage points. In Tests most of the decline in Bangladesh wins went to draws. Bangladesh still won more often in each format. This comparison measures the combined effect of selection, batting order, roles and provisional ratings. It does not isolate a particular player or establish the cause of any real-world discrepancy.

Next investigate [individual ratings](028-player-ratings.md) and [economy sensitivity](029-economy-weight.md) separately. The [tailender question](017-tailenders.md) remains open pending an external benchmark for last-pair survival.
