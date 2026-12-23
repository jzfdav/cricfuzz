# 003 · Test comparison graphs compress both innings

**P2 · Fixed**

Compare two 60-over Test innings on the scoreboard or results screen. The graph uses the entire 450-over match budget, leaving most of the plot empty and crowding 91 labels onto the horizontal axis.

Fit both series to the longer innings and space labels for the available width. Preserve the fixed comparison ranges for T20 and ODI.

The shared graph now rounds the longer Test series up to a ten-over interval and adjusts tick spacing to the plot width. Unit tests cover both series orders, compact and expanded widths, the full Test budget and fixed limited-overs comparisons.
