# 036 · Calibrate ICC weights across all ODI and Test pairings

**Evaluated 31 December 2026 · Retain 0.2 for ODIs and 0.2 for Tests**

India–West Indies alone favored a stronger modifier. Across the league, 0.3 and 0.4 produced fewer upsets and worse pooled historical scores than 0.2. The choice between 0.1 and 0.2 depends on how often each pairing gets to count. The simulator offers all pairings, so we give particular weight to performance averaged equally across pairs. Keep the existing 5% cap. T20 was outside this review.

## Evidence for the decision

Lower multiclass Brier scores are better. For each fixture, sum the squared differences between the simulated probabilities and actual indicators for team A winning, team B winning, a draw and a tie. The pooled columns give each fixture equal weight. The pair columns first average within each pairing and then give each pairing equal weight. The 2026 columns show the most recent subset separately.

| Weight | ODI pooled | ODI pair | ODI 2026 | Test pooled | Test pair | Test 2026 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 0.4537 | 0.4582 | 0.5032 | 0.6016 | 0.5864 | **0.8325** |
| 0.1 | **0.4313** | 0.4142 | **0.4863** | **0.5955** | 0.5669 | 0.8962 |
| 0.2 | 0.4332 | **0.4114** | 0.5169 | 0.5960 | **0.5556** | 0.9273 |
| 0.3 | 0.4387 | 0.4205 | 0.5402 | 0.6030 | 0.5577 | 0.9661 |
| 0.4 | 0.4417 | 0.4210 | 0.5559 | 0.6149 | 0.5650 | 0.9631 |

- **ODI.** Across 218 fixtures and 32 pairings, reducing the weight to 0.1 improved the fixture average by 0.00194. The 95% interval for the score change was −0.01418 to +0.01121. The latest 33 fixtures across 11 pairings favored 0.1. Revisit if that advantage persists across more opponents.
- **Test.** Across 126 fixtures and 23 pairings, reducing the weight to 0.1 improved the fixture average by just 0.00042. The interval was −0.01634 to +0.01949. Disabling ICC performed best in the latest 17 fixtures across eight pairings. This is a warning against strengthening the modifier.
- **Draws need separate investigation.** The historical Test simulations at 0.2 predicted 7.61 draws across 126 fixtures where 24 occurred. The latest 17 had seven draws against 1.28 expected. Dropping to 0.1 gave 1.25 expected. Investigate time lost, declarations, fourth-innings survival and pitch evolution under [Test context](018-test-context.md) before further tuning team strength. The data do not establish which mechanism causes the shortfall.

Intervals use 2,000 paired bootstrap resamples of whole team pairings, preserving the matches within each pairing. They describe sampling uncertainty under that grouping. Shared teams, simulation error and uncertainty in reconstructed lineups remain. No single optimum is established.

## Current application

270,000 matches used the December XIs, recent form, matchup weights and venue data. For each of the 45 pairings in each format, run seeds 1–200 with either side hosting and on neutral ground at five weights. Each format and weight covers 27,000 matches. The pitch, toss and opening batting side matched across weights for every seed and scenario.

| Format | Weight | Upsets | Mean first innings | Runs per over | Draws | Innings wins | Mean run margin | Mean wicket margin |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ODI | 0 | 41.79% | 265.82 | 5.517 | 0 | 0 | 62.85 | 4.65 |
| ODI | 0.1 | 36.24% | 265.50 | 5.513 | 0 | 0 | 66.49 | 4.74 |
| ODI | 0.2 | 32.42% | 265.39 | 5.513 | 0 | 0 | 69.33 | 4.85 |
| ODI | 0.3 | 30.07% | 265.20 | 5.510 | 0 | 0 | 71.17 | 4.88 |
| ODI | 0.4 | 28.83% | 265.29 | 5.511 | 0 | 0 | 72.21 | 4.91 |
| Test | 0 | 41.32% | 342.17 | 3.590 | 2,325 | 1,917 | 152.62 | 5.40 |
| Test | 0.1 | 31.69% | 342.14 | 3.590 | 2,252 | 2,233 | 156.48 | 5.51 |
| Test | 0.2 | 27.95% | 342.23 | 3.590 | 2,199 | 2,530 | 160.25 | 5.60 |
| Test | 0.3 | 25.63% | 343.13 | 3.589 | 2,198 | 2,695 | 161.34 | 5.65 |
| Test | 0.4 | 24.96% | 342.97 | 3.589 | 2,200 | 2,684 | 163.63 | 5.68 |

An upset is a lower-rated win. All games with unequal known ratings count in the denominator, including draws and ties. Two ODI pairings have equal points. Seventeen Test pairings include unranked Afghanistan or Ireland. These receive no modifier. Margin averages include only wins by that method. A weight change mostly affects winners and margins. Scoring stays similar.

## Historical comparisons

1. **Current squads against prior outcomes.** Compare the same host and pair against 434 ODIs across 41 pairings and 241 Tests across 36 pairings from 2018 onward. The 2022 onward subset favored 0.2 for both formats. From 2018 onward, 0.1 led by less than 0.0005 in each format. These comparisons overlap the career and venue inputs and cannot establish predictive accuracy. Some pairings lack usable history.
2. **Dated replay.** A separate 202,500 simulations used 162 distinct season, format, pair and host combinations at five weights and 250 seeds each. Each fixture reuses the appropriate probability distribution. Use June through April following each May ICC update, with the final window ending December 2026. The early group uses 2019–21 updates, development uses 2022–23, and validation uses 2026. No complete 2024–25 annual points tables were used. Keep the latest group separate when interpreting the pooled results.
3. **Reconstructed squads.** Each June snapshot uses the latest available XI of exactly 11 players per side and format before June. Estimate batting order from previous batting positions and choose five bowling options by legal balls per appearance. Apply [career rating formulas](../scripts/rate-players.py) to earlier Cricsheet deliveries since 2002 with role priors from that snapshot. Freeze the XI for that window. Historical matches use the engine's default pace style, generic pitches and fixed host bonuses of 2% in ODIs and 3% in Tests. Modern matchups, form and opponent-specific venue tables are omitted. These are approximations. Engine parameters were calibrated on overlapping seasons, so even the latest group is a retrospective check.
4. **Sources.** [Cricsheet men's archives](https://cricsheet.org/downloads/) supply [match records](../data/036-results.csv). Exclude no-results, fewer than two innings and outcomes with a special method. Host follows the ground country if a participant, otherwise neutral. Append the [Melbourne Boxing Day draw](https://www.cricbuzz.com/live-cricket-scores/151239/new-zealand-tour-of-australia-2026-27-3rd-test). [Afghanistan is withheld](https://cricsheet.org/withheld-matches/), so [Afghan aggregates](../data/036-afghanistan.csv) use the Crickrida head-to-head pages linked in [venue records](../data/venue-records.csv), with the [Sharjah result corrected from ICC](https://www.icc-cricket.com/news/zimbabwe-clinch-thriller-against-afghanistan-to-seal-test-series). Those aggregates include available results regardless of special method and are used only for the current-squad comparison. Exclude unranked teams from dated replays.
5. **ICC annual sources** for the [stored points](../data/036-annual.json) are [2019](https://www.icc-cricket.com/media-releases/india-and-england-remain-on-top-after-annual-rankings-update), [2020](https://www.icc-cricket.com/media-releases/australia-advance-to-the-top-of-mens-test-and-t20i-rankings), [2021 Test](https://www.icc-cricket.com/news/india-remain-on-top-of-mrf-tyres-icc-mens-test-team-rankings), [2021 ODI](https://www.icc-cricket.com/media-releases/new-zealand-top-ranked-odi-side-after-annual-update-to-mrf-tyres-icc-mens-team-rankings), [2022](https://www.icc-cricket.com/media-releases/australia-consolidate-top-position-in-tests-after-annual-update), [2023 Test](https://www.icc-cricket.com/media-releases/india-overtake-australia-to-become-no-1-test-side-consolidate-position-at-top-of-t20i-rankings), [2023 ODI](https://www.icc-cricket.com/media-releases/australia-retain-top-position-in-mrf-tyres-icc-mens-odi-team-rankings-after-annual-update), [2026 Test](https://www.icc-cricket.com/media-releases/australia-remain-at-the-top-in-men-s-test-and-women-s-odi-rankings-after-annual-update), [2026 ODI](https://www.icc-cricket.com/media-releases/india-retain-top-position-in-men-s-odi-team-rankings-after-annual-update).

## Reproduction and outputs

Run `SIM_DATE=2026-12-31 SIM_ICC=0.2 node scripts/compare-rosters.mjs 200 --venue 1 first` and repeat for second and neutral and each weight. The historical command is `node scripts/compare-rosters.mjs 250 --historical 1 0.2 combined.json` with the fixture input in the accompanying replay archive. Run its replay.sh from the repository root with the extracted directory as argument. The archive includes the original outputs and a summary script. Use a separate copy when regenerating.

- [Every simulated pairing and venue](../docs/036-pairings.csv) and [observed results by host](../docs/036-observed.csv). A and B follow the pair order. Zero observed games indicate missing evidence.
- [Scores by historical window with uncertainty](../docs/036-scores.csv) and [current scoring, margins and upsets](../docs/036-simulation.csv).
