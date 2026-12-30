"""Generate issue 032 form overrides from dated international score lines."""
import argparse
import csv
import json
import io
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AS_OF = date(2026, 12, 30)
# Window days, match limit, prior balls faced and prior balls bowled.
CONFIG = {"t20": (210, 10, 150, 180), "odi": (270, 8, 250, 300), "test": (365, 5, 400, 600)}
FIELDS = "innings outs runs faced bowled conceded wickets".split()


def read(name):
    with (ROOT / "data" / name).open() as source:
        for row in csv.DictReader(source):
            yield (row["team"], row["format"], row["name"]), row


def calculate(player, career, games, fmt):
    if career["level"] != "international":
        return {}
    days, _, bat, bowl = CONFIG[fmt]
    sample = Counter()
    for age, row in games:
        weight = 0.5 ** (2 * age / days)
        for field in FIELDS:
            sample[field] += weight * int(row[field])

    base = {k: int(career[k]) for k in FIELDS if k != "outs"}
    base["outs"] = base["innings"] - int(career["not_outs"])
    form = {}

    def adjust(attr, numerator, denominator, prior, balls, volume):
        if not (player.get(attr) and base[numerator] and base[denominator] and sample[balls]):
            return
        rate = base[numerator] / base[denominator]
        # Add career-rate opportunities before measuring relative deviation.
        delta = (sample[numerator] / rate - sample[denominator]) / (sample[denominator] + prior)
        cap = 0.04 * sample[balls] / (sample[balls] + volume / 3)
        value = round(player[attr] * (1 + max(-cap, min(cap, 0.12 * delta))), 4)
        if value != player[attr]:
            form[attr] = value

    adjust("battingSkill", "runs", "outs", 8, "faced", bat)
    adjust("aggression", "runs", "faced", bat, "faced", bat)
    adjust("bowlingSkill", "wickets", "bowled", bowl, "bowled", bowl)
    adjust("economy", "conceded", "bowled", bowl, "bowled", bowl)
    return form


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    careers = dict(read("player-careers.csv"))
    games = defaultdict(list)
    seen = set()
    for key, row in read("recent-form.csv"):
        match = key, row["source"]
        if key not in careers or match in seen:
            raise ValueError(f"Unknown or duplicate score line {match}")
        seen.add(match)
        age = (AS_OF - date.fromisoformat(row["date"])).days
        if 0 <= age < CONFIG[key[1]][0]:
            games[key].append((age, row))

    report = io.StringIO()
    writer = csv.writer(report, lineterminator="\n")
    attributes = ["battingSkill", "aggression", "bowlingSkill", "economy"]
    totals = ["runs", "outs", "faced", "bowled", "conceded", "wickets"]
    writer.writerow(["team", "format", "name", "matches", "latest", *totals,
                     *[a + "PctChange" for a in attributes]])
    for path in sorted((ROOT / "public/teams").glob("*.json")):
        team = json.loads(path.read_text())
        team["formWindow"] = {"from": AS_OF.isoformat(), "until": (AS_OF + timedelta(days=90)).isoformat()}
        for fmt, squad in team["rosters"].items():
            for player in squad:
                key = team["id"].lower(), fmt, player["name"]
                limit = CONFIG[fmt][1]
                recent = sorted(games[key], key=lambda pair: pair[0])[:limit]
                form = calculate(player, careers.pop(key), recent, fmt)
                writer.writerow([
                    team["id"], fmt, player["name"], len(recent),
                    recent[0][1]["date"] if recent else "",
                    *[sum(int(row[k]) for _, row in recent) for k in totals],
                    *[round((form[a] / player[a] - 1) * 100, 3) if a in form else 0
                      for a in attributes],
                ])
                if form:
                    player["form"] = form
                else:
                    player.pop("form", None)
        if args.check:
            if json.loads(path.read_text()) != team:
                raise SystemExit(f"Stale form in {path}")
        else:
            path.write_text(json.dumps(team, ensure_ascii=False, indent="\t") + "\n")
    if careers:
        raise ValueError(f"Unused career rows {list(careers)}")

    path = ROOT / "docs/032-players.csv"
    if args.check:
        if path.read_text() != report.getvalue():
            raise SystemExit(f"Stale report in {path}")
    else:
        path.write_text(report.getvalue())


if __name__ == "__main__":
    main()
