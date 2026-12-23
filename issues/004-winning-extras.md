# 004 · Winning extras promise another delivery

**P3 · Fixed**

With one run required, finish a chase with a wide or no-ball. `CommentaryEngine` promises another delivery or a free hit even though the match has ended.

Describe the decisive extra without promising more play. Keep the existing wording for extras during a continuing innings.

The commentary checks the updated score before promising another ball. Four regression cases verify the continuing and winning messages across T20, ODI and Test chases.
