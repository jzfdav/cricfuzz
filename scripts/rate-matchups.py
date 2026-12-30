"""Build precomputed delivery weight multipliers from international batting splits."""
import argparse
import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Minimum direct meeting, prior exposure for run rate and wicket rate in balls.
CONFIG = {"t20": (24, 100, 200), "odi": (48, 160, 320), "test": (90, 240, 480)}


def read(name):
    with (ROOT / "data" / name).open(encoding="utf8") as stream:
        yield from csv.DictReader(stream)


def sample(row, prefix=""):
    balls, runs, outs = (int(row[(prefix + k) if prefix else k.lower()])
                         for k in ("Balls", "Runs", "Outs"))
    if min(balls, runs, outs) < 0 or outs > balls:
        raise ValueError(row)
    return balls, runs, outs


def clamp(value, limit):
    return max(-limit, min(limit, value))


def contrast(left, right, prior, metric):
    """Rate difference relative to the combined rate, with small samples shrunk."""
    a, b = left[0], right[0]
    total = left[metric] + right[metric]
    if not a or not b or not total:
        return 0
    rate = total / (a + b)
    return (left[metric] / a - right[metric] / b) / rate / (1 + prior/a + prior/b)


def weights(boundary, wicket):
    return {"boundary": round(1 + clamp(boundary, 0.12), 5),
            "wicket": round(1 + clamp(wicket, 0.15), 5)}


def calculate(row, meetings):
    minimum, run_prior, out_prior = CONFIG[row["format"]]
    splits = {style: sample(row, style.lower()) for style in ("Pace", "Spin")}
    pace, spin = splits.values()
    if min(pace[0], spin[0]) < 12:
        return None
    # Exposure-weighted mean remains 1 before rounding. No career skill boost.
    runs = clamp(0.5 * contrast(pace, spin, run_prior, 1), 0.08)
    outs = clamp(0.4 * contrast(pace, spin, out_prior, 2), 0.10)
    total = pace[0] + spin[0]
    result = {"Pace": weights(runs * spin[0]/total, outs * spin[0]/total),
              "Spin": weights(-runs * pace[0]/total, -outs * pace[0]/total)}
    named = {}
    for record in meetings:
        direct = sample(record)
        style = record["style"]
        # Archived meetings against Afghan bowlers are absent from the current
        # international archives. Their style reference already excludes them.
        others = splits[style]
        if record["inStyleSample"] == "yes":
            others = tuple(x-y for x, y in zip(others, direct))
        elif record["inStyleSample"] != "no":
            raise ValueError(record)
        if min(others) < 0 or direct[0] < minimum or record["bowler"] in named:
            raise ValueError(record)
        if others[0] < minimum:
            continue
        # Only the residual against other bowlers of this style enters the override.
        base = result[style]
        named[record["bowler"]] = weights(
            base["boundary"] - 1 + clamp(0.25 * contrast(direct, others, run_prior, 1), 0.04),
            base["wicket"] - 1 + clamp(0.2 * contrast(direct, others, out_prior, 2), 0.05))
    if named:
        result["bowlers"] = named
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    meetings = defaultdict(list)
    for r in read("batter-bowler.csv"):
        meetings[r["format"], r["batter"]].append(r)
    rows = {}
    for r in read("batting-splits.csv"):
        key = r["team"], r["format"], r["batter"]
        if key in rows:
            raise ValueError(key)
        rows[key] = r
    updates = {}
    for path in sorted((ROOT / "public/teams").glob("*.json")):
        team = json.loads(path.read_text())
        for fmt, xi in team["rosters"].items():
            for player in xi:
                key = team["id"], fmt, player["name"]
                values = calculate(rows.pop(key), meetings.pop(key[1:], []))
                player.pop("matchups", None)
                if values:
                    player["matchups"] = values
        updates[path] = team
    if rows or meetings:
        raise ValueError("Unused matchup inputs")
    for fmt in CONFIG:
        bowlers = {}
        for team in updates.values():
            for p in team["rosters"][fmt]:
                if p["role"] in ("Bowler", "All-Rounder"):
                    if p["name"] in bowlers:
                        raise ValueError(f"Ambiguous bowler name: {p['name']}")
                    bowlers[p["name"]] = (team["id"], p["bowlingStyle"])
        for team in updates.values():
            for p in team["rosters"][fmt]:
                for name in p.get("matchups", {}).get("bowlers", {}):
                    if name not in bowlers or bowlers[name][0] == team["id"]:
                        raise ValueError(f"Invalid opponent: {fmt} {name}")
    for path, team in updates.items():
        if args.check:
            if json.loads(path.read_text()) != team:
                raise SystemExit(f"Stale matchups in {path}")
        else:
            path.write_text(json.dumps(team, ensure_ascii=False, indent="\t") + "\n")


if __name__ == "__main__":
    main()
