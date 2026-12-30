# 027 · Refresh the ten national squads

**P0 · Fixed**

The 15 simulations used dated XIs. Only five England Test players appeared in the December touring squad. Shakib featured in all three Bangladesh XIs despite missing the three sampled squads.

Source a representative playing XI per team and format. Preserve batting order, wicketkeeping and enough eligible bowlers. Document sources and assumptions.

[Research and simulation notes](research.md)

Updated 30 XIs across the ten [team files](../public/teams/). [Selection sources and provisional ratings](../docs/06-rosters.md) identify 151 new player-format entries and 179 retained entries. Squad inclusion is a selection snapshot, not a statement about retirement.

[Automated checks](../src/test/unit/rosters.test.ts) cover team identity, XI size, unique names, one designated keeper and at least five usable bowlers. The build copied all ten JSON files unchanged. All seven Chromium tests passed.
