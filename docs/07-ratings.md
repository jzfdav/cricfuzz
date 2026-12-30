# Player ratings

The 30 December 2026 snapshot covers 211 players in 30 XIs. The [career table](../data/player-careers.csv) has one row per team, format and roster name, including the profile URL. Figures reflect the public pages available at collection time. Updates to live profiles may lag matches or differ from this snapshot.

## Evidence and exceptions

326 rows use the corresponding international career columns from Cricbuzz, including [Phil Salt](https://www.cricbuzz.com/profiles/10479/philip-salt), [Joe Root](https://www.cricbuzz.com/profiles/8019/joe-root) and [Rashid Khan](https://www.cricbuzz.com/profiles/10738/rashid-khan). T20 uses T20Is. Balls bowled are legal deliveries. Conceded runs are charged to the bowler.

Four entries lacked an international sample in that format. The following records receive reduced weight and never contribute to the group averages.

| Roster | Player | Evidence | Matches |
|---|---|---|---:|
| England Test | [Liam Patterson-White](https://cricketarchive.com/Nottinghamshire/Players/1304/1304450/1304450.html) | First-class | 75 |
| Sri Lanka Test | [Anjala Bandara](https://www.mrcricketuae.com/players/anjala-bandara/stats/) | First-class | 31 |
| Ireland T20 | [Gavin Hoey](https://cricketarchive.com/Archive/Players/2100/2100713/2100713.html) | Twenty20 | 36 |
| Ireland T20 | [Reuben Wilson](https://www.cricketarchive.com/CricketIreland/Players/2464/2464961/2464961.html) | Twenty20 | 18 |

For Patterson-White, Hoey and Wilson, balls faced are estimates rounded from 100 × runs divided by published strike rate (57.81, 135.43 and 72.72 respectively). Bandara has no bowling sample. Bangladesh’s Khaled Ahmed had no T20I batting innings in the snapshot. Both his batting inputs therefore use the T20 bowler group average.

## Calculation

Run `python3 scripts/rate-players.py --check` from the repository root to verify the ratings offline. After updating the CSV or changing roles, run `python3 scripts/rate-players.py` to regenerate all teams. Missing or unused rows fail validation. Keep the source and sample level with each update. Group averages can change across teams when an XI changes.

The [generator](../scripts/rate-players.py) pools international totals by format and role. Keepers join specialist batters. All-rounders and bowlers each form separate groups. For each rate, divide the group’s total numerator by its total exposure to get a prior rate. Blend the player’s record with that prior using

```
adjusted rate = (weight × numerator + prior exposure × prior rate)
                / (weight × exposure + prior exposure)
```

International observations have weight 1. Domestic observations have weight 0.25, reduced further when necessary to cap their effective exposure at one third of the prior exposure. This limits their share of the blended rate to 25%. Zero opportunities leave the prior unchanged. Batters and keepers with no balls bowled get zero for both bowling inputs.

| Format | Aggression anchor | Prior dismissals | Prior balls faced | Prior balls bowled |
|---|---:|---:|---:|---:|
| T20 | 90 | 8 | 150 | 180 |
| ODI | 82 | 8 | 250 | 300 |
| Test | 65 | 8 | 400 | 600 |

For the following ratios, divide the player’s adjusted rate by the corresponding pooled specialist rate in that format. Batting uses the batter group as reference and bowling uses the bowler group.

- Batting skill uses runs per dismissal (innings less not-outs). Round `85 + 30 × ln(ratio)` and limit to 20–99.
- Aggression uses runs per ball faced. Round `anchor × ratio^0.8` and limit to 35–99.
- Bowling skill uses wickets per legal ball. Round `88 + 35 × ln(ratio)` and limit to 40–99.
- Economy equals six times adjusted runs conceded per legal ball, rounded to two decimals.

The anchors, bounds and prior sizes are modeling choices on the game’s existing scale. The logarithms reduce the effect of extreme averages. Strike rate approximates aggression and also reflects batting ability and match context. Career totals omit adjustments for venue, opposition quality and recent form. The [paired simulation](../issues/028-player-ratings.md) measures the effect of these choices on the engine. It cannot validate real-world win probabilities.
