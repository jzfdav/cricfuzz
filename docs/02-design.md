# CricFuzz match design

## Match lifecycle

The Preact screens read signals from `GameState`. `GameEngine` owns the delivery timer. `MatchController` schedules innings restarts and result navigation. Pause, reset and rematch cancel pending work. Rematches rebuild player stats from the loaded rosters before the toss and warm-up boosts.

Each format's roster in `public/teams` defines the batting order. The first two players open. Change the array order to change the lineup. Bowling selection uses available overs, spell fatigue, style and phase. Spell state resets for each innings.

## One delivery

1. `SimulationEngine` samples a delivery using player skills, pitch, phase and chase pressure. Tests can supply a context and random number generator. For Tests, `priorBalls` counts deliveries in completed innings.
2. `GameplayService` passes the outcome to `StatsEngine` and adds commentary. A run-out counts against the batting team alone. Odd runs change ends. Six legal balls complete an over.
3. `MatchController` records a snapshot before resetting squads or showing the result. The history field `overs` stores legal balls. Use `formatOvers` to display it.
4. The result screen aggregates batting and bowling figures across those snapshots. It shares the aggregate between the match description and leaderboards.

## Extras

The simulator models standalone one-run extras. It omits combined events such as a boundary off a no-ball or a run-out while taking a bye.

| Code | Delivery | Legal ball | Charged to bowler | Change ends |
|---|---|---|---|---|
| Wd | Wide | No | Yes | No |
| Nb | No-ball | No | Yes | No |
| B | Bye | Yes | No | Yes |
| Lb | Leg bye | Yes | No | Yes |

A limited-overs no-ball grants a free hit through the next legal delivery. Run-outs remain possible. Maiden overs depend on runs charged to the bowler, so byes can increase the score during a maiden.

## Match results

T20 and ODI innings last up to 120 and 300 legal balls respectively. The chase ends as soon as the target is reached, including on an extra.

Tests share 2,700 legal balls across up to four innings. The simulator automatically enforces the follow-on when the first side leads by at least 200 runs after both sides bat once. The third batting side must erase its aggregate deficit to avoid an innings defeat. Its aggregate lead plus one sets the fourth-innings target.

An all-out fourth innings at level scores produces a tie. Time expiring with wickets in hand before the target is reached produces a draw. The model omits declarations, weather interruptions and session breaks.

See the [action plan](05-action-plan.md) for verification results.
