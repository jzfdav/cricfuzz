# 031 · Model pace and spin matchups

**P1 · Implemented**

Player bowling styles exist but the delivery weights lack individual batter ability against pace and spin.

Use sourced splits where available and a neutral fallback. Test balanced, seaming and turning pitches.

[Research and simulation notes](research.md)

## Snapshot and evidence

The [batting splits](../data/batting-splits.csv) cover 330 player-format entries from ten teams on 30 December 2026. They measure international batting against each bowling style. [Named meetings](../data/batter-bowler.csv) identify current bowling options with enough direct exposure to consider a separate adjustment. These are records of the available deliveries, with incomplete coverage of some careers.

| Format | Pace balls | Spin balls | Unclassified | Style profiles | Named overrides |
|---|---:|---:|---:|---:|---:|
| T20I | 35,578 | 23,585 | 862 | 87 | 170 |
| ODI | 107,530 | 71,670 | 1,285 | 103 | 271 |
| Test | 168,116 | 119,047 | 1,995 | 97 | 260 |

Most data comes from [Cricsheet men's international archives](https://cricsheet.org/downloads/) since 2003 and [the Register](https://cricsheet.org/register/). Team and registry ID identify batters. Bowling classifications use [cricketdata player metadata](https://github.com/robjhyndman/cricketdata/blob/master/data/player_meta.rda) and confirmed roster styles for otherwise unresolved current bowling options. Fast and medium count as pace. Break, wrist spin, orthodox, slow and googly styles count as spin. Ambiguous mixed styles and unidentified bowlers without a reliable classification are omitted. The classification describes the usual bowler style, not the variation on an individual ball.

[Cricsheet currently excludes Afghanistan](https://cricsheet.org/article/explanation-for-withholding-of-afghanistani-matches/). Separate public historical archives supply Afghan batting samples and direct meetings against Afghan bowlers. Afghanistan's records are older and incomplete, particularly in Tests. Short-name matching in those archives uses team and player aliases. Blank IDs in the table indicate unavailable or name-based matches.

- T20Is use [international records through 2023](https://www.kaggle.com/datasets/jamiewelsh2/ball-by-ball-it20) plus the [2024 World Cup](https://www.kaggle.com/datasets/pardeep19singh/icc-mens-t20-world-cup-2024).
- ODIs use [2002–2023 records](https://www.kaggle.com/datasets/utkarshtomar736/odi-mens-cricket-match-data-2002-2023) plus the [2023 World Cup](https://www.kaggle.com/datasets/pardeep19singh/icc-mens-world-cup-2023). Match IDs were checked for overlap before combining the tournament and general files.
- Tests use the [2020 archive, version 1](https://www.kaggle.com/datasets/veeralakrishna/cricsheet-a-retrosheet-for-cricket/versions/1), covering Afghanistan's four Tests in 2018–2019.

Count balls faced excluding wides and super overs, runs off the bat and bowler-attributed dismissals of the striker. Exclude run-outs and retirements. Historical meetings against Afghan bowlers are additional direct evidence outside the other nine teams' main style totals. The inStyleSample flag prevents subtracting those deliveries twice.

## Calculation

Run `python3 scripts/rate-matchups.py` after refreshing the inputs, then `python3 scripts/rate-matchups.py --check` to verify all team files. [The generator](../scripts/rate-matchups.py) precomputes multipliers for fours and sixes together, and a separate one for wickets. [SimulationEngine](../src/engine/SimulationEngine.ts) uses one named override when available, otherwise the bowling style. Missing data leaves the existing delivery weights unchanged. No new random draws are introduced. The original pitch, economy, venue and ICC adjustments remain in force.

For two samples with A and B balls, the contrast is the difference in rates divided by their pooled rate and then by `1 + prior/A + prior/B`. Zero pooled rate yields zero contrast. The rates are runs per ball and dismissals per ball. Run rate approximates boundary production. The multipliers change relative weights before normalization, so a 5% weight change does not imply a five-point change in probability.

| Format | Run prior | Wicket prior | Minimum direct balls and minimum remaining same-style balls |
|---|---:|---:|---:|
| T20 | 100 | 200 | 24 |
| ODI | 160 | 320 | 48 |
| Test | 240 | 480 | 90 |

- Require at least 12 balls against each style. For pace relative to spin take half the scoring contrast and 40% of dismissal contrast, limited to ±8% and ±10%. Center these around one according to exposure, preserving each batter's average input before rounding.
- Compare a named bowler against the remaining same-style sample. Add 25% of scoring contrast and 20% of dismissal contrast, capped at ±4% and ±5%. Combined weights stay within 0.88–1.12 for boundaries and 0.85–1.15 for wickets.
- A direct meeting can qualify for the source table but still lack support for an override. Of 702 candidate records, 701 qualified. All 43 roster entries with insufficient style coverage remain neutral.

Thresholds, coefficients and bounds are modeling choices. Career splits can also reflect opposition quality, pitch, batting position and phase. The model makes no claim that the observed differences are entirely caused by bowling style.

## Comparison protocol

Run `node scripts/compare-rosters.mjs 1000 --venue 1 neutral` from the project root. Repeat with `first` and `second` for both hosting directions. Append `--without-matchups` to each command to reproduce the previous model using the same teams. Pair by scenario, format, matchup and seed. The first five seeds of each disabled run reproduced all 2,025 corresponding issue 030 rows exactly. Unit tests exercise balanced, green and dusty surfaces for each format, including style selection, named overrides, and missing style data.

## Results against issue 030

The comparison used 405,000 new matches against the 405,000 saved issue 030 rows. Each of the 45 pairings played 1,000 seeds per format at neutral, first-team home and second-team home venues. Pitch, toss and first batting team matched for every pair. The final results include a rerun of all 81,000 Afghanistan fixtures after adding 30 further direct matchups against Afghan bowlers. A repeat of the first five seeds in every setting reproduced 2,025 final results.

| Format | Version | Mean first innings | Runs/over | Wickets/100 legal balls | Draws | Ties | Upset rate |
|---|---|---:|---:|---:|---:|---:|---:|
| T20 | Before | 175.02 | 8.970 | 6.138 | 0 | 1,392 | 38.17% |
| T20 | After | 174.96 | 8.961 | 6.136 | 0 | 1,589 | 38.24% |
| ODI | Before | 268.21 | 5.544 | 2.880 | 0 | 865 | 41.52% |
| ODI | After | 268.23 | 5.545 | 2.881 | 0 | 907 | 41.56% |
| Test | Before | 343.14 | 3.581 | 1.726 | 11,094 | 168 | 40.55% |
| Test | After | 341.64 | 3.581 | 1.734 | 10,514 | 203 | 40.57% |

Each row includes 135,000 games. The upset rate is the fraction of all fixtures with known unequal ICC ratings won by the lower-rated side. Across all venues it changed by at most 0.07 percentage points. Test draw frequency fell from 8.22% to 7.79%, extending the low-draw concern from issue 029. T20 ties rose from 1.03% to 1.18%. These are simulated outcomes, not an independent validation of the coefficients.

Across each pairing's 3,000 games per format, the median absolute shift in the first listed team's win rate was 0.70 percentage points for T20, 0.83 for ODI and 1.13 for Tests. The largest changes using this measure were India against Ireland in T20 (−2.67 points), England against New Zealand in ODIs (−2.97) and Bangladesh against Ireland in Tests (−3.53). Subsequent draws can diverge after one delivery changes. A changed outcome count includes any change of winner, draw or tie status, irrespective of margin. It is distinct from a net win-rate shift.

### Example

In the sampled Test records, Joe Root scored 333 off 666 balls with 11 dismissals against Jasprit Bumrah. Against all classified pace bowlers the corresponding totals were 9,166 off 16,532 with 192 dismissals. The precomputed pace weights are 0.98118 for boundaries and 1.02136 for wickets. Against Bumrah the combined weights are 0.96258 and 1.07136, replacing those pace weights.

[All team averages](../docs/031-teams.csv) use 9,000 games per team, venue role and format. [Pairing results](../docs/031-pairings.csv) use 1,000 per row with team A first. [Pitch results](../docs/031-pitches.csv) include aggregate and venue groups as well as each of the five surfaces. The groups overlap and should not be added together.
