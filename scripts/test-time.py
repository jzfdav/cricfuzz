"""Build Test ground/team reports and a frozen distribution of reduced playing time."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
with (ROOT / 'data/018-tests.csv').open() as f:
    games = list(csv.DictReader(f))
teams = set(json.loads((ROOT / 'src/data/venues.json').read_text()))
assert len({g['id'] for g in games}) == len(games)


def report(name, rows):
    draws = sum(g['outcome'] == 'draw' for g in rows)
    writer.writerow([name, len(rows), draws, round(100 * draws / len(rows), 2) if rows else ''])


with (ROOT / 'docs/018-draws.csv').open('w') as f:
    writer = csv.writer(f, lineterminator='\n')
    writer.writerow(['group', 'tests', 'draws', 'drawPct'])
    report('All', games)
    report('Playable pairs', [g for g in games if {g['teamA'], g['teamB']} <= teams])
    for team in sorted(teams):
        played = [g for g in games if team in (g['teamA'], g['teamB'])]
        report(team, played)
        report(team + ' home', [g for g in played if g['country'] == team])
        report(team + ' away', [g for g in played if g['country'] in (g['teamA'], g['teamB']) and g['country'] != team])
        report(team + ' neutral', [g for g in played if g['country'] not in (g['teamA'], g['teamB'])])
    for field in ('country', 'ground'):
        for value in sorted({g[field] for g in games}):
            report(field + ' ' + value, [g for g in games if g[field] == value])


# Draw lengths proxy time available. Do not treat a quick win as lost time.
def reduced(g):
    return g['outcome'] == 'draw' and int(g['legalBalls']) < 390 * 6


sample = [g for g in games if g['start'] < '2022' and g['legalBalls']]
overs = sorted(round(int(g['legalBalls']) / 6) for g in sample if reduced(g))
prior = len(overs) / len(sample)
rates = {'neutral': round(prior, 6)}
for team in sorted(teams):
    local = [g for g in sample if g['country'] == team]
    # Shrink sparse local samples toward the global rate with 32 prior matches.
    rates[team] = round((sum(map(reduced, local)) + 32 * prior) / (len(local) + 32), 6)
# Keep the short list on one line to match the repository's JSON formatting.
rates_json = json.dumps(rates, indent='\t').replace('\n', '\n\t')
(ROOT / 'src/data/test-time.json').write_text(
    '{\n\t"reducedOvers": ' + json.dumps(overs) + ',\n\t"rates": ' + rates_json + '\n}\n'
)
