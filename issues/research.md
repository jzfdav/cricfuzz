# Bangladesh and England · review baseline

30 December 2026 · Men’s international cricket · CricFuzz revision `58a5946`

## Evidence before the roster refresh

| Format | Historical results (ENG–BAN) | ICC rating (ENG–BAN) | Simulated wins (ENG–BAN) |
|---|---|---|---|
| T20I | 1–3 | [269–222, 27 Dec](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/t20i) | 2–3 |
| ODI | 20–5 | [95–79, 20 Dec](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/odi) | 2–3 |
| Test | 9–1 | [102–72, 1 Dec](https://www.iccchampionstrophy.com/rankings/team-rankings/mens/test) | 1–4 |

[Historical meetings](https://cricketfieldguide.com/head-to-head/bangladesh-v-england) span different generations. All three Bangladesh T20I wins came in [one home sweep in 2023](https://www.icc-cricket.com/news/shakib-al-hasan-reveals-lofty-goal-for-bangladesh). England [won a T20I series in Australia](https://www.icc-cricket.com/news/top-ranking-confirmed-as-england-celebrate-series-triumph). Bangladesh [won three home ODI series before losing 0–3 in South Africa](https://www.thedailystar.net/sports/cricket/news/bangladesh-slip-10th-odi-rankings-after-sa-whitewash-4355651).

I would favour England on neutral grounds in each format. The five simulated matches per format used random pitches and dated selections. They do not establish bias or predict a specific venue. The earlier 70% neutral England estimate was a judgment call, unsuitable as a calibration target. Test player attributes and conditions separately.

| Previous XI average | Bangladesh | England |
|---|---|---|
| T20 batting / bowling | 86.6 / 91.8 | 89.6 / 89.6 |
| ODI batting / bowling | 89.1 / 92.6 | 89.6 / 89.6 |
| Test batting / bowling | 88.7 / 92.6 | 90.6 / 89.4 |

Batting uses the first seven and bowling uses the highest-rated five eligible players. Shakib Al Hasan was in every Bangladesh XI at ratings of 92–94 for batting and 94–96 for bowling. None of the three sampled Bangladesh squads included him. Only five members of the old England Test XI appeared in the South Africa touring squad. Absences can reflect injury or rest.

## Investigation order

Start with [rosters](027-rosters.md), then establish a [seeded comparison](033-seeded-validation.md) before changing [ratings](028-player-ratings.md), [economy](029-economy-weight.md) or [survival](017-tailenders.md). Track [venue](030-venue.md), [matchups](031-bowling-matchups.md) and [recent form](032-recent-form.md) independently. Issues 014–026 and 034 record the match observations, including those from India–Australia.

## Follow-up

The [roster refresh](027-rosters.md) and [6,000-match comparison](033-seeded-validation.md) are complete. The comparison uses identical starting conditions for each pair of old and new XIs. Keep the table above as the original 15-match observation.

[Issue 028](028-player-ratings.md) records the subsequent 6,000-match comparison with selection held fixed. England gained ground in ODIs and Tests, while Bangladesh extended its T20 lead.

[Issue 029](029-economy-weight.md) isolates bowling economy in 15,000 matches. Equalizing it moved England's T20 win rate from 40.7% to 66.5%. [Issue 035](035-icc-team-strength.md) records the separate ICC team rating proposal.

The [029 recalibration](029-economy-weight.md#recalibration-and-all-team-comparison) compares 270,000 matches across all ten teams. Use the [updated pairing results](../docs/029-economy-pairings.csv) as the baseline for subsequent experiments.

[Issue 035](035-icc-team-strength.md) tests the ICC modifier after economy recalibration. The defaults are k = 0.4 for T20 and k = 0.2 for ODIs and Tests. Use the [format and gap comparison](../docs/035-icc-summary.csv) for the three tested settings.

[Issue 030](030-venue.md) adds host selection, city conditions and precomputed opponent effects. Its [home and away comparison](../docs/030-home-away.csv) covers all 270 hosting directions across the three formats. Neutral results reproduce issue 035.

[Issue 031](031-bowling-matchups.md) adds pace and spin profiles for 287 player-format entries and 701 named overrides. The [405,000-match comparison](../docs/031-pairings.csv) holds issue 030 conditions fixed. Monitor increased T20 ties and fewer Test draws in future calibration work.

[Issue 032](032-recent-form.md) replaces random warm-ups with dated form for 312 of 330 player-format entries. The [neutral control](../docs/032-control.csv) isolates form from the removal of warm-ups. Monitor the increase in Test scoring and draws.

[Issue 036](036-icc-calibration.md) retains 0.2 for ODIs and Tests after 472,500 simulations. Historical Test draws were substantially underpredicted.

[Issue 018](018-test-context.md) compares 364 historical Tests with 45 simulated pairings. The updated model raised draws from 8.14% to 14.63% on an equal schedule and from 6.51% to 12.82% on the observed fixture mix.
