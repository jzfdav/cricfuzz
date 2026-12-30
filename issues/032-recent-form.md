# 032 · Separate recent form from baseline ability

**P2 · Implemented · Snapshot 30 December 2026**

The previous match start picked one random player per team, raised aggression by 10–30% and lowered economy by 10–30%. It could reward an out-of-form player or give a batter a bowling economy. Match start no longer changes ratings or announces a fictional warm-up performance.

## Coverage

All ten teams and all three international formats are covered. The [source rows](../data/recent-form.csv) include 2,100 player performances from 167 matches. The [player report](../docs/032-players.csv) shows each XI member's most recent included match, raw totals after the match limit and percentage changes from baseline. Each format has 110 roster slots.

| Format | Window | Latest matches per player | Matches sourced | Slots with data | Slots adjusted |
| --- | ---: | ---: | ---: | ---: | ---: |
| T20I | 210 days | 10 | 59 | 103 | 103 |
| ODI | 270 days | 8 | 69 | 107 | 107 |
| Test | 365 days | 5 | 39 | 103 | 102 |

A match counts when the player batted or bowled. Both Test innings share a match date and slot. Ignore super overs, exclude wides from balls faced and exclude wides and no-balls from legal deliveries. Charge bat runs, wides and no-ball extras to bowlers. Exclude run outs and other dismissals without bowler credit from wickets.

Most records use [Cricsheet men's internationals](https://cricsheet.org/downloads/) and the player IDs in [batting splits](../data/batting-splits.csv). [Cricsheet withholds Afghanistan matches](https://cricsheet.org/withheld-matches/), so 19 scorecards from [Crickrida](https://crickrida.com/matches/) supply both teams' figures. Three further Tests use myKhel scorecards for [Zimbabwe–Afghanistan](https://www.mykhel.com/cricket/afghanistan-vs-zimbabwe-2026-2nd-test-scorecard-m274664/), [South Africa–England](https://www.mykhel.com/cricket/south-africa-vs-england-2026-2nd-test-scorecard-m269794/) and [Australia–New Zealand](https://www.mykhel.com/cricket/australia-vs-new-zealand-2026-3rd-test-scorecard-m270223/). Dates refer to match starts. Archive delays, incomplete scorecards and uncertain name matches can leave gaps. Unmatched players retain their baseline.

## Calculation

[The generator](../scripts/rate-form.py) compares weighted recent performances to [individual international career rates](../data/player-careers.csv) within each format. The careers overlap the recent sample. This dampens changes for new players. The weight halves halfway through the window. The T20I window includes Ireland's two June internationals at reduced weight.

| Attribute | Performance measure | Prior opportunities in T20I / ODI / Test |
| --- | --- | --- |
| Batting skill | Runs per dismissal | 8 / 8 / 8 dismissals |
| Aggression | Runs per ball faced | 150 / 250 / 400 balls |
| Bowling skill | Wickets per legal ball | 180 / 300 / 600 balls |
| Economy | Runs conceded per legal ball | 180 / 300 / 600 balls |

Add the prior at the career rate, then apply 12% of the resulting relative deviation to the attribute. Limit the absolute percentage change to 4% times weighted balls divided by weighted balls plus one third of the corresponding ball prior. Lower economy is better. Missing or zero career rates, non-international proxies and unused skills stay unchanged. These parameters are conservative modeling choices pending predictive validation.

For example, Harry Brook's 453 runs off 222 balls in ten T20Is raised batting skill 2.42%. His five Tests lowered it 2.33%. Rashid Khan's 26 wickets in eight ODIs raised bowling skill 2.76%. Ben Calitz's two older T20Is raised batting skill just 0.29%. Liam McCarthy's sole Test matched his career record, leaving all four attributes unchanged.

Each team JSON stores the adjusted values separately from career ratings. Roster selection reads them once before applying ICC and venue multipliers. The snapshot is valid from 30 December 2026 through 29 March 2027 UTC. Outside that range the base ratings apply. To refresh, update dated rows and career records, advance AS_OF in the generator and run `python3 scripts/rate-form.py`, then `python3 scripts/rate-form.py --check`.

## Simulation comparison

All 45 pairings used seeds 1–1,000 in each format on neutral ground and with either side hosting. The 405,000 matches were compared with the archived [issue 031](031-bowling-matchups.md) runs. Removing the warm-up lottery changes the subsequent random sequence. A second comparison uses 135,000 neutral matches with form disabled and no lottery, so both sides of that comparison start deliveries at the same point in the random sequence.

Run `SIM_DATE=2026-12-30 node scripts/compare-rosters.mjs 1000 --venue 1 neutral` and repeat with `first` and `second` for each host. Append `--without-form` to the neutral command for the control.

| Format | Mean first innings, 031 → 032 | Runs per over, 031 → 032 | Neutral mean first innings, form off → on | England neutral wins vs Bangladesh, 031 → 032 |
| --- | ---: | ---: | ---: | ---: |
| T20I | 174.96 → 176.28 | 8.961 → 9.023 | 175.62 → 176.21 | 72.1% → 75.3% |
| ODI | 268.23 → 269.84 | 5.545 → 5.579 | 269.20 → 269.69 | 52.0% → 53.8% |
| Test | 341.64 → 349.13 | 3.581 → 3.606 | 345.69 → 348.22 | 57.9% → 59.8% |

Test draws increased from 10,514 to 12,223 across 135,000 matches (7.79% → 9.05%). In the neutral control they increased from 3,970 to 4,313 out of 45,000 (8.82% → 9.58%). Review Test scoring and draws against independent match results before increasing the weights.

The largest neutral win-rate moves with form alone were Ireland +1.57 and India −1.47 percentage points in T20Is, Afghanistan +2.39 and India −2.21 in ODIs, and Zimbabwe +1.71 and Australia −2.22 in Tests. Each team played 9,000 neutral matches per format. Opponents' form contributes to those shifts. For England against Bangladesh, form alone changed neutral wins by +3.0, −0.9 and −0.4 points respectively. Small differences in individual 1,000-match fixtures may reflect simulation noise. These runs measure sensitivity and do not establish improved predictive accuracy.

See [all pairings](../docs/032-pairings.csv), [team win rates](../docs/032-teams.csv), [pitch and scoring totals](../docs/032-pitches.csv) and [neutral controls](../docs/032-control.csv). Changed outcomes count differences in winner, tie or draw, including changes caused by random sequence divergence.
