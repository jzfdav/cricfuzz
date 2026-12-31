"""Build the venue lookups in each team JSON. Run after refreshing the input snapshots."""
import argparse
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
YEAR = 2026
# Skill prior, expected home lift in share of decisive wins.
DEFAULTS = {"T20": (0.015, 0.02), "ODI": (0.02, 0.04), "TEST": (0.03, 0.08)}


def read_csv(name):
    with (ROOT / name).open(encoding="utf8") as file:
        return list(csv.DictReader(file))


def clamp(value, bound):
    return max(-bound, min(bound, value))


def records():
    results = {}
    for r in read_csv("data/venue-records.csv"):
        a, b, host = r["teamA"], r["teamB"], r["host"]
        x, y = int(r["winsA"]), int(r["winsB"])
        if x + y + int(r["other"]) != int(r["played"]):
            raise ValueError(r)
        if host == "unknown":
            continue
        for first, second, wins in [(a, b, x), (b, a, y)]:
            key = r["format"], first, second, host
            if key in results:
                raise ValueError(key)
            results[key] = (wins, x + y, int(r["last"]))
    return results


def neutral_shares():
    # Frozen issue 035 estimates avoid feeding venue effects back into the model.
    shares = {}
    for r in read_csv("docs/035-icc-pairings.csv"):
        fmt = r["format"]
        if float(r["k"]) != (0.4 if fmt == "T20" else 0):
            continue
        a, b = r["pairOrGap"].split("-")
        x, y = int(r["winsA"]), int(r["winsB"])
        shares[fmt, a, b] = x / (x + y)
        shares[fmt, b, a] = y / (x + y)
    return shares


def residuals():
    history = records()
    changes = {}
    for (fmt, host, visitor), neutral in neutral_shares().items():
        prior, lift = DEFAULTS[fmt]
        wins, n, last = history.get((fmt, host, visitor, host), (0, 0, YEAR))
        # Compare the host's record here against the same opponent elsewhere.
        # Eight neutral pseudo-results prevent an isolated match dominating.
        other_wins, other_n = 8 * neutral, 8
        for location in (visitor, "neutral"):
            w, count, _ = history.get((fmt, host, visitor, location), (0, 0, YEAR))
            other_wins += w
            other_n += count
        expected = min(1, other_wins / other_n + lift)
        evidence = (wins - n * expected) / (n + 12)
        freshness = 0.5 ** (max(0, YEAR - last) / 10)
        changes[fmt, host, visitor] = clamp(0.12 * freshness * evidence, prior)
    return changes


def build():
    venues = json.loads((ROOT / "data/venue-rates.json").read_text())
    ratings = json.loads((ROOT / "src/data/icc-ratings.json").read_text())
    changes = residuals()
    yield ROOT / "src/data/venues.json", venues["cities"]
    for path in sorted((ROOT / "public/teams").glob("*.json")):
        team = json.loads(path.read_text())
        own = team["id"]
        team["conditions"] = {}
        for fmt, (prior, _) in DEFAULTS.items():
            rates = venues["formats"][fmt]
            n, rpo = rates[own]["matches"], rates[own]["rpo"]
            shift = clamp((rpo / rates["all"]["rpo"] - 1) * n / (n + 10), 0.1) if rpo else 0
            opponents = {}
            points = ratings[fmt]["ratings"]
            for other in sorted(venues["cities"]):
                if other == own:
                    continue
                a, b = points[own], points[other]
                icc = clamp(ratings[fmt]["strength"] * (a - b) / (a + b), 0.05) if a and b else 0
                # Split the matchup correction equally across the two sides.
                opponents[other] = {
                    "neutral": 1 + icc,
                    "home": 1 + (icc + prior + changes[fmt, own, other] / 2),
                    "away": 1 + (icc - changes[fmt, other, own] / 2),
                }
            team["conditions"][fmt] = {
                "date": ratings[fmt]["date"], "flatThreshold": 0.2 + shift, "opponents": opponents
            }
        yield path, team


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for path, obj in build():
        if args.check:
            if json.loads(path.read_text()) != obj:
                raise SystemExit(f"Stale data in {path}")
        else:
            path.write_text(json.dumps(obj, ensure_ascii=False, indent="\t") + "\n")
