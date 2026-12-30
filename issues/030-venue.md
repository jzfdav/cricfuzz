# 030 · Model home and neutral conditions

**P1 · Implemented**

Pitch is randomized without a venue. Bangladesh won three home ODI series in 2026 before losing 0–3 in South Africa.

Represent home, away and neutral venues and validate conditions independently of team identity. Avoid fixed winner bonuses.

[Research and simulation notes](research.md)

## Venue selection

Select neutral ground or either side as host. The choice follows the team slot when changing teams and the host ID during play. The scoreboard and result show the city, host and pitch. Rematches retain the venue and reload the original rosters. New configurations start neutral.

Each team has one representative home city. Afghanistan uses [Sharjah as a designated home](https://www.icc-cricket.com/news/sharjah-to-become-home-of-afghanistan-cricket). The historical source classifies third-country games as neutral, so this designation does not retroactively count UAE fixtures as Afghanistan home wins.

## Head-to-head evidence

The [venue records](../data/venue-records.csv) contain the men's venue splits for all 45 pairs from Crickrida as retrieved on 30 December 2026. Each row links to the source. There were 5,327 recorded matches across the three formats including drawn, tied, abandoned and unknown-location results. Source coverage varies by team and era. The venue tables group draws, ties and no-results as Other. Only wins and losses at known locations inform the adjustment. A missing split contributes no observations. Of 270 possible host, visitor and format combinations, 211 have at least one decisive home result.

| Visitor in Bangladesh | T20I W–L | ODI W–L | Test W–L |
|---|---:|---:|---:|
| [England](https://crickrida.com/head-to-head/bangladesh-vs-england-5359e3/) | 0–3 | 10–3 | 5–1 |
| [India](https://crickrida.com/head-to-head/bangladesh-vs-india-9f5109/) | 3–0 | 18–6 | 8–0 |

The India ODI and Test records each exclude two other outcomes. England's three T20I losses came in [one series in 2023](https://www.icc-cricket.com/news/shakib-al-hasan-reveals-lofty-goal-for-bangladesh). India's last recorded T20I there was in 2016. The model gives small, older samples less influence. Neither T20I record determines the ODI or Test inputs.

## Precomputed conditions

[The generator](../scripts/venue-matchups.py) writes 27 matchup entries per team across three formats and nine opponents. Each contains final home, away and neutral multipliers for batting and bowling skill. The ten files contain 810 multipliers and 30 pitch thresholds in total. A match loads only its two team files. No history is loaded in the browser. The [engine](../src/engine/Venue.ts) reads one scale per side and applies it once to local copies. Legacy data and explicit ICC experiments can still use the ICC calculator. On each ball the engine uses the same attributes as before.

1. Start from the [035](035-icc-team-strength.md) ICC adjustment and a host familiarity prior of 1.5% for T20, 2% for ODI and 3% for Tests. Add nothing for a neutral venue.
2. Estimate the host's strength against this opponent from its decisive away and neutral results, with eight additional games weighted by its frozen [035 neutral share](../docs/035-icc-pairings.csv) of decisive wins. Add 2, 4 or 8 percentage points respectively for the expected home lift, capped at 100%.
3. For W wins from N decisive home meetings, the correction is `0.12 × (W − N × expected) / (N + 12)`. Apply a ten-year half-life based on the last year of the venue split, then bound the magnitude by the format's familiarity prior. All matches in the split share this age factor because only the last year is available. No decisive meetings means zero correction.
4. Add half the correction to the host's skill adjustment and subtract half from the visitor's. This lets the same city affect visiting sides differently while keeping the two sides' total skill adjustment constant. The existing seeded pitch, toss, warm-up and delivery randomness supplies variation. There is no additional forced upset event or predetermined winner.

The prior, shrinkage, bounds and aging are modeling choices. Historical opponents, squad changes and eras can confound these records. These simulations test the behavior of the model. They cannot establish real-world prediction accuracy.

## City profiles

[Cricsheet men's JSON archives](https://cricsheet.org/downloads/) supply [scoring rates](../data/venue-rates.json) for 2015–2026 among the app teams plus Pakistan and South Africa. The archives omit Afghanistan. City rates include all eligible matches at that city irrespective of the sides playing. We excluded matches with fewer than two innings, no result or a recorded result method. Super overs are omitted from scoring totals. The city scoring rate is a proxy for playing conditions. It does not measure soil or seam movement directly.

Transfer probability between the Flat and Green pitch categories by `(city RPO / overall RPO − 1) × matches / (matches + 10)`, bounded to ±10 percentage points. The other three pitch categories stay at 20% each. Missing data, including Tests in Sharjah, uses the neutral mixture. This preserves the same number of random draws. Toss winners stay paired, but a different pitch can change the captain's decision.

## Reproduction

- Refresh the historical CSV from its linked men's venue tables. To rebuild the city snapshot, run `python3 scripts/venue-rates.py ARCHIVE_DIRECTORY > data/venue-rates.json` with the three men's zip files.
- Run `python3 scripts/venue-matchups.py` after changing inputs. Use `python3 scripts/venue-matchups.py --check` to verify the checked-in tables.
- Run `node scripts/compare-rosters.mjs 1000 --venue 1 neutral`, then repeat with `first` and `second` in place of `neutral`, saving each CSV separately. Host order follows the pair code. For the surface controls use 125 seeds and `first-pitch` or `second-pitch`. These controls select both teams on neutral ground before drawing the city's pitch.

## Results

Across all 45 pairs, 1,000 seeds per pairing and format produced 135,000 neutral matches and 270,000 hosted matches. All neutral rows matched the issue 035 defaults exactly. The toss winner matched in every comparison. Of the hosted matches, 8,739 had a different pitch and 3,501 had a different first batting side from their neutral counterpart.

| Format | Neutral win rate per side | Uniform home win rate | Matchup home win rate | Away win rate | Hosted draws | Hosted ties |
|---|---:|---:|---:|---:|---:|---:|
| T20 | 49.49% | 51.34% | 51.65% | 47.31% | 0 | 934 |
| ODI | 49.67% | 53.52% | 54.41% | 44.96% | 0 | 571 |
| Test | 45.50% | 53.67% | 54.38% | 37.61% | 7,105 | 110 |

Uniform means the same familiarity prior for every host in that format, without the opponent correction. The neutral rate counts each side once per game. Home and away rates use 90,000 hosted games per format. Rounding, ties and draws account for differences from 100%.

In a separate matched control with 125 seeds per direction (11,250 matches per format), changing only the pitch distribution gave designated hosts win rates of 49.48%, 49.75% and 45.91% in T20, ODI and Test respectively. Applying the skill adjustments on the same pitches produced 51.56%, 54.64% and 55.32%. Most of the simulated home lift comes from the assumed familiarity adjustment. Hosted runs per over were 8.97, 5.55 and 3.59 compared with 8.97, 5.54 and 3.56 on neutral grounds.

Among hosted matches with unequal known ICC ratings, the lower-rated team won 38.12% of T20s, 41.41% of ODIs and 40.62% of Tests. Uniform home effects yielded 38.27%, 41.72% and 41.00%. The correction did not increase overall upset frequency. The ICC rating label is used for comparison even in formats without an active ICC modifier.

### Bangladesh hosting England and India

The smaller 1,000-seed T20 samples gave a noisy comparison, so we extended those two pairings to 10,000 seeds per setting. These runs include the original seeds and are reported separately.

| Bangladesh T20 win rate | Neutral | Dhaka pitch only | Dhaka with familiarity | Change vs neutral |
|---|---:|---:|---:|---:|
| vs England | 25.61% | 25.70% | 29.23% | +3.62 pp |
| vs India | 29.21% | 29.19% | 30.04% | +0.83 pp |

England remained a slight favorite relative to India in these separate fixtures. The larger decline in England's win rate reflects the greater adjustment for this matchup. Historical sweeps do not guarantee another sweep.

See [team averages](../docs/030-venue-teams.csv), [all scenarios](../docs/030-venue-pairings.csv) and [historical records alongside each simulated hosting direction](../docs/030-home-away.csv). In the pairings file, team A is the first code in the pair. In the home and away file, a blank last year means no recorded home meetings.
