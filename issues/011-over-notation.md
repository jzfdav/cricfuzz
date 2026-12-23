# 011 · Completed overs display as delivery numbers

**P3 · Fixed**

The scoreboard showed 5.6 when the middle overs began.

Display 6.0 on the scoreboard and preserve 5.6 in delivery commentary.

The scoreboard uses formatOvers for completed balls. The regression test checks 5.5, the sixth delivery at 5.6, the 6.0 total and a subsequent wide at 6.1.
