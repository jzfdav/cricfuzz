# 018 · Show the aggregate Test position and improve draw realism

**P1 · Implemented · 31 December 2026**

At 37/1 in the third innings, Australia led by 136. The scoreboard previously showed only the innings score. The [live scoreboard](../src/components/Scoreboard.tsx) now shows completed totals in batting order, the current lead or deficit, follow-on status and overs left across the whole match. In a chase, level scores still require one run to win. The results screen records any overs lost.

## Observed draws

The [match ledger](../data/018-tests.csv) covers 364 men's Tests with play in 2018–2026, with 48 draws (13.19%) across 74 grounds. Among the ten playable sides facing each other, 37 of 241 matches were drawn (15.35%). The [ground and team report](../docs/018-draws.csv) splits each side's results by home, away and neutral. Country refers to the physical ground. For example, UAE fixtures between Afghanistan and Zimbabwe count as neutral in the historical comparison. The app represents an Afghanistan home selection with Sharjah.

The table compares each side's complete observed record including other international opponents with an equal schedule of 5,400 simulations per side per version. Opponents, eras and venue frequencies differ. These are descriptive comparisons.

| Side | Observed draws / Tests | Observed | Before | Updated |
| --- | ---: | ---: | ---: | ---: |
| Afghanistan | 3 / 16 | 18.75% | 12.02% | 19.28% |
| Australia | 13 / 83 | 15.66% | 8.20% | 14.98% |
| Bangladesh | 6 / 62 | 9.68% | 8.17% | 14.20% |
| England | 12 / 108 | 11.11% | 3.24% | 9.17% |
| India | 11 / 85 | 12.94% | 8.61% | 14.65% |
| Ireland | 0 / 13 | 0% | 7.93% | 14.22% |
| New Zealand | 12 / 68 | 17.65% | 8.20% | 14.94% |
| Sri Lanka | 13 / 66 | 19.70% | 8.41% | 15.15% |
| West Indies | 11 / 68 | 16.18% | 7.17% | 13.76% |
| Zimbabwe | 4 / 27 | 14.81% | 9.50% | 15.94% |

Ground samples are often small. Lord's had two draws in 16 Tests, the Oval none in nine, Melbourne one in nine, Seddon Park one in five and Sharjah one in two. Enforcing those raw rates would make some venues incapable of producing draws. Bangladesh and Ireland still run high in this comparison, while Sri Lanka runs low.

### Sources

- [Cricsheet men's Test archive](https://cricsheet.org/downloads/) provided 346 records. Count legal balls across innings and consolidate renamed grounds. The two December 26 scorecards supplement the archive for [Australia–New Zealand](https://www.icc-cricket.com/tournaments/world-test-championship/news/rain-in-melbourne-curtails-new-zealand-wtc-push) and [South Africa–England](https://www.mykhel.com/cricket/south-africa-vs-england-2026-2nd-test-scorecard-m269794/).
- [Cricsheet excludes Afghanistan](https://cricsheet.org/withheld-matches/). Add 16 played Tests from [Crickrida](https://crickrida.com/teams/afghanistan-c69153/) and the opponent pages in [venue records](../data/venue-records.csv). Cross-check [Tolerance Oval](https://cricketireland.ie/captains-view/), [Abu Dhabi](https://www.wisden.com/match/6e62ff09-4111-44dd-b5a0-3f528db1469a), the [first Sharjah draw](https://acb.af/en-US/post/afghanistan-and-zimbabwes-first-test-ends-in-a-draw-after-five-days-of-competitive-cricket) and [Zimbabwe's second Test win](https://www.icc-cricket.com/news/zimbabwe-clinch-thriller-against-afghanistan-to-seal-test-series). Exclude the abandoned 2024 Afghanistan–New Zealand fixture with no play. Blank ball counts are excluded from the time model.

## Engine changes

- The [ICC playing conditions](https://www.icc-cricket.com/news/mens-test-match-clause-12-start-of-play-cessation-of-play) provide for interrupted play and revised overs. The simulator retains a simplified 450-over maximum. [The generator](../scripts/test-time.py) uses 147 archive Tests from 2018–21. Twelve draws lasted less than 390 overs. Their rounded lengths, 134–385 overs, form an empirical sample of curtailed schedules. Quick wins provide no evidence that time was lost.
- For each host, add 32 matches at the global rate of 12/147 to the local counts before estimating the short-schedule probability. This limits the effect of sparse grounds. Neutral and missing samples use the pooled rate. The 390-over cutoff and prior are modeling choices. Short draws are an imperfect proxy for lost time, which can also reflect slow over rates or early agreements. The simulation announces the budget at the toss, without predicting actual weather or simulating individual stoppages.
- [Test time](../src/engine/TestTime.ts) samples once per match. All innings share the budget. A shortened game can end in a win, tie or draw. In the updated league, 956 of 2,263 shortened games still produced a result other than a draw.
- [Fourth-innings batting](../src/engine/BattingEngine.ts) becomes more defensive when over 36 runs remain and the required rate exceeds five. The reduction reaches 35% at seven runs per over and affects boundaries and wicket risk. Close finishes retain attacking intent. No changes to ICC weights, venue skill, ODIs or T20s.

## Paired simulations

Reuse the [issue 036](036-icc-calibration.md) baseline at ICC weight 0.2. Each version covers 45 pairings × 3 host settings × 200 seeds, plus 53 dated Test scenarios × 250 seeds. The two new runs total 80,500 simulations. The control uses defensive batting with the full clock. Pitch, toss and first batting side matched throughout. No simulated match exceeded its budget and every draw exhausted it.

| Current XIs | Draws / 27,000 | Draw rate | Mean first innings | Runs/over | Ties |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous | 2,199 | 8.14% | 342.23 | 3.590 | 32 |
| Defense only | 2,854 | 10.57% | 342.23 | 3.583 | 32 |
| Defense and time | 3,950 | 14.63% | 342.03 | 3.585 | 29 |

Reweighting the simulations by the actual pairings and hosts of the 241 playable fixtures changes the draw rates to 6.51%, 8.72% and 12.82% respectively. The updated estimate remains 2.53 percentage points below the observed 15.35%.

| Dated XIs | Actual draws | Expected before | Defense only | Updated | Outcome Brier before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| All 126 fixtures | 24 | 7.61 | 10.55 | 16.06 | 0.5960 → 0.5733 |
| 60 fixtures from 2022 snapshots onward | 11 | 3.60 | 5.14 | 7.79 | 0.6146 → 0.5951 |
| Latest 17 in 2026 | 7 | 1.28 | 1.74 | 2.49 | 0.9273 → 0.8579 |

The dated comparison weights each scenario by its actual fixtures. Lower Brier scores indicate better agreement across wins, draws and ties. The earliest seasons overlap the timing sample. Later fixtures are separate from that sample, though other engine settings use overlapping data. Draws are still underpredicted in the dated replay. Direct interruption and declaration data would help separate the remaining causes.

## Reproduction

Regenerate [time profiles](../src/data/test-time.json) and the draw report with `python3 scripts/test-time.py`. [All simulation rows by pairing](../docs/018-pairings.csv) list the baseline, control and update, plus totals per host. Team A and B follow pair order.

Run `SIM_TESTS_ONLY=1 SIM_DATE=2026-12-31 SIM_ICC=0.2 node scripts/compare-rosters.mjs 200 --venue 1 first` and repeat with second and neutral. For the dated replay use `SIM_TESTS_ONLY=1 node scripts/compare-rosters.mjs 250 --historical 1 0.2 combined.json` with the issue 036 fixture file. Set SIM_FULL_TIME=1 for the control. The runner uses a separate deterministic time sample so the extra draw does not shift delivery randomness.

Unit tests cover the original 136-run lead, a level follow-on, final-ball wins, shortened draws, defensive intent and reset. Chromium verifies the live clock at 320 px.
