# 013 · Winning boundary produces negative chase figures

**P2 · Fixed**

India reached 216/5 chasing 213 at 18.1. During the result delay the scoreboard said “India need -3 runs” and showed a required rate of -1.64.

Show the match result once the chase ends and keep the required rate at zero when the target has been passed.

The live scoreboard displays the result during the transition. A regression test recreates 216 chasing 213 at 18.1 and verifies a zero required rate and a winning result.
