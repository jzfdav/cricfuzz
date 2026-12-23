# 005 · Chase probability undervalues easy finishes

**P1 · Fixed**

India needed 4 from 18 with six wickets left and saw 59%. At 4 from 16 with five wickets left it fell to 47%.

Give both situations a strong advantage while keeping a penalty for last-wicket chases.

The limited-overs heuristic now tapers the wicket and momentum adjustments below ten required runs per remaining wicket. The regression test reproduced 47% before the fix and now checks both easy chases, a last-wicket chase, one ball left and terminal results. These estimates are not calibrated against historical matches.
