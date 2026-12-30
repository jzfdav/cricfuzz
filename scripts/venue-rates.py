"""Generate venue scoring references from local Cricsheet men's JSON archives."""
import json
import sys
import zipfile
from pathlib import Path

cities = dict(IND="Mumbai", AUS="Melbourne", BAN="Dhaka", ENG="London",
              NZ="Hamilton", SL="Colombo", IRE="Dublin", WI="Bridgetown",
              AFG="Sharjah", ZIM="Harare")
teams = {json.loads(p.read_text())["name"] for p in Path("public/teams").glob("*.json")}
teams.update(["Pakistan", "South Africa"])
data = {"cities": cities, "formats": {}}
for fmt, stem in [("T20", "t20s"), ("ODI", "odis"), ("TEST", "tests")]:
    groups = {key: [0, 0, 0] for key in ["all", *cities]}
    with zipfile.ZipFile(Path(sys.argv[1]) / (stem + "_male.zip")) as archive:
        for line in archive.read("README.txt").decode().splitlines():
            parts = line.split(" - ")
            if len(parts) != 6 or not "2015-" <= parts[0] < "2027-":
                continue
            if not set(parts[5].split(" vs ")) <= teams:
                continue
            match = json.loads(archive.read(parts[4] + ".json"))
            info = match["info"]
            result = info["outcome"]
            if len(match["innings"]) < 2 or "method" in result or result.get("result") == "no result":
                continue
            runs = balls = 0
            for inn in match["innings"]:
                if inn.get("super_over"):
                    continue
                for over in inn["overs"]:
                    for ball in over["deliveries"]:
                        runs += ball["runs"]["total"]
                        balls += not {"wides", "noballs"}.intersection(ball.get("extras", {}))
            for key, totals in groups.items():
                if key == "all" or info.get("city") == cities[key]:
                    totals[0] += 1
                    totals[1] += runs
                    totals[2] += balls
    data["formats"][fmt] = {
        key: dict(matches=n, rpo=round(6*runs/balls, 3) if balls else None)
        for key, (n, runs, balls) in groups.items()
    }
print(json.dumps(data, indent="\t"))
