"""Regenerate roster ratings offline from the checked-in career snapshot."""
import argparse
import csv
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Aggression anchor, batting balls and bowling balls of prior exposure.
FORMATS = {"t20": (90, 150, 180), "odi": (82, 250, 300), "test": (65, 400, 600)}
FIELDS = "matches innings not_outs runs faced bowled conceded wickets".split()


def careers():
    rows = {}
    with (ROOT / "data/player-careers.csv").open(encoding="utf8") as file:
        for row in csv.DictReader(file):
            key = row["team"], row["format"], row["name"]
            stats = Counter({field: int(row[field]) for field in FIELDS})
            stats["outs"] = stats["innings"] - stats["not_outs"]
            level = row["level"]
            if (key in rows or min(stats.values()) < 0 or not stats["matches"]
                    or not row["source"] or level not in ("international", "FC", "T20")
                    or (level == "FC" and key[1] != "test")
                    or (level == "T20" and key[1] != "t20")):
                raise ValueError(f"Invalid or duplicate career for {key}")
            rows[key] = stats, level != "international"
    return rows


def rating(value, floor):
    return max(floor, min(99, round(value)))


def calculate(fmt, role, stats, proxy, pools):
    anchor, faced, bowled = FORMATS[fmt]
    prior = pools[role]
    bat = pools["Batter"]
    bowl = pools["Bowler"]

    def estimate(metric, exposure, strength):
        # Domestic evidence gets at most one third of the prior exposure,
        # hence at most one quarter of the combined weight.
        sample = stats[exposure]
        weight = min(0.25, strength / (3 * max(1, sample))) if proxy else 1
        expected = prior[metric] / prior[exposure]
        return (weight * stats[metric] + strength * expected) / (weight * sample + strength)

    average = estimate("runs", "outs", 8)
    pace = estimate("runs", "faced", faced)
    batting = rating(85 + 30 * math.log(average / (bat["runs"] / bat["outs"])), 20)
    aggression = rating(anchor * (pace / (bat["runs"] / bat["faced"])) ** 0.8, 35)
    skill = economy = 0
    if role != "Batter" or stats["bowled"]:
        rate = estimate("wickets", "bowled", bowled)
        skill = rating(88 + 35 * math.log(rate / (bowl["wickets"] / bowl["bowled"])), 40)
        economy = round(6 * estimate("conceded", "bowled", bowled), 2)
    return dict(battingSkill=batting, aggression=aggression, bowlingSkill=skill, economy=economy)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail on stale ratings without writing")
    args = parser.parse_args()
    rows = careers()
    teams = {}
    pools = defaultdict(lambda: defaultdict(Counter))
    entries = []
    for path in sorted((ROOT / "public/teams").glob("*.json")):
        team = teams[path] = json.loads(path.read_text(encoding="utf8"))
        for fmt, xi in team["rosters"].items():
            for player in xi:
                role = player["role"]
                if role == "WicketKeeper":
                    role = "Batter"
                stats, proxy = rows.pop((path.stem, fmt, player["name"]))
                if not proxy:
                    pools[fmt][role].update(stats)
                entries.append((player, fmt, role, stats, proxy))
    if rows:
        raise ValueError(f"Unused careers: {list(rows)}")
    stale = []
    for player, fmt, role, stats, proxy in entries:
        values = calculate(fmt, role, stats, proxy, pools[fmt])
        if any(player[k] != v for k, v in values.items()):
            stale.append((player["name"], fmt))
            player.update(values)
    if args.check and stale:
        raise SystemExit(f"Stale ratings: {stale}")
    if not args.check:
        for path, team in teams.items():
            path.write_text(json.dumps(team, ensure_ascii=False, indent="\t") + "\n", encoding="utf8")
    print(f"{len(entries)} entries checked, {len(stale)} updated")


if __name__ == "__main__":
    main()
