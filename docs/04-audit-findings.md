# CricFuzz Codebase Audit Findings

**Date:** 2026-12-22\
**Commit Audited:** `c3b3c0e` (`main`)

---

## Architecture Overview

CricFuzz is a Preact + TypeScript + `@preact/signals` + Tailwind + Vite PWA cricket simulation engine:

- **State (`src/engine/GameState.ts`):** Global singleton of Preact signals, format/phase configs, computed stats, and reset helpers.
- **Orchestration:** `GameEngine.ts` (loop timer + facade) → `MatchController.ts` → `MatchSetupService.ts` & `GameplayService.ts`.
- **Engines:** `SimulationEngine.ts`, `BattingEngine.ts`, `BowlingEngine.ts`, `StatsEngine.ts`, `CommentaryEngine.ts`.
- **Data (`public/teams/*.json`):** 10 international teams with `t20`, `odi`, and `test` rosters (11 players each).
- **UI (`src/components/`):** `ConfigScreen.tsx`, `Scoreboard.tsx`, `CommentaryFeed.tsx`, `Controls.tsx`, `WormGraph.tsx`, `ResultScreen.tsx`, `EffectsOverlay.tsx`.

---

## 1. Bugs & Logic Flaws

### High Priority (P0 — Runtime & Correctness)

1. **Runaway / duplicate `setTimeout` game loops**
   - `src/engine/GameEngine.ts` (lines 67–78) stores `this.timer` but never calls `clearTimeout(this.timer)` in `stopMatch()`, `resetToConfig()`, or `rematch()`. Toggling Pause → Play quickly spawns concurrent loops running at 2×, 3×, … speed.
   - `GameEngine.loop()` only checks `if (GameState.matchResult.value) return;` after `playBall()`, not `if (!GameState.isRunning.value) return;`. When `switchInnings()` pauses the match and schedules a 2s restart, `loop()` still schedules another tick underneath.
   - `src/engine/MatchController.ts` (lines 204–207, 223–225) schedules unstored `setTimeout`s for innings switches (2s) and result navigation (3s). Navigating back to config or starting a rematch during those windows lets the stale timer re-start the match or jump to the result screen.

2. **Bowling spell state and transient match state leak across innings & rematches**
   - `BowlingEngine.reset()` (`src/engine/BowlingEngine.ts`, lines 15–17) is never called anywhere. Spell fatigue persists across Test innings and rematches.
   - `resetMatchState()` (`src/engine/GameState.ts`, lines 255–279) does not reset `bowler`, `striker`, `nonStriker`, `lastEvent`, or `currentMindset`.
   - `selectBestBowler()` records spell stats for `GameState.bowler.value` before selecting the next bowler. At the start of a new match/innings it updates spell data for the opposite team's last bowler (or the literal default string `"Bowler"`).
   - `MatchController.startMatch()` (lines 48–63) mutates `p.aggression` (+10–30%) and `p.economy` (-10–30%) directly on the active squad objects. `rematch()` skips `startMatch()` and reuses those mutated objects instead of re-cloning fresh rosters from `team1Data` / `team2Data`.

3. **Maiden over commentary credits `"The batter"`**
   - `src/engine/GameplayService.ts` (line 131) calls `this.commentary.getMaidenCommentary()` without passing `bowlerName`.
   - `src/engine/CommentaryEngine.ts` (lines 15–19, 109–115) passes `undefined` to `getSurname()`, which falls back to `"The batter"`, producing lines like `"MAIDEN OVER! Brilliant stuff from The batter."`.

4. **Rules of Hooks violation in `WormGraph`**
   - `src/components/WormGraph.tsx` (lines 31–54) returns early on `if (!data || data.length === 0) return null;` before calling `useState` and `useWormGraphScales`.

5. **Swallowed `loadTeams()` errors**
   - `src/engine/MatchSetupService.ts` (lines 32–37) catches fetch/parse errors and sets `GameState.matchResult.value` instead of rethrowing. `ConfigScreen.tsx`'s `try/catch` (lines 16–28) never catches the failure, so `performToss()` and `startMatch()` proceed with missing or stale teams.

### Medium Priority (P1 — Logic, Phase & UI Issues)

6. **Non-transitive comparator in bowler selection**
   - `src/engine/StatsEngine.ts` (lines 95–100) calls `getSelectionScore()` (which adds `Math.random() * 20` in `BowlingEngine.ts`, line 127) inside `Array.sort()`.

7. **T20 over 15 (16th over) falls between bowling phases**
   - `src/engine/BowlingEngine.ts` (lines 113–120) defines `isMiddle` as `currentOver < 15` and `isDeath` as `currentOver >= 16`, leaving over index 15 without spinner or pacer bias (unlike `GameState.formatConfigs.phases.T20`).

8. **10th-wicket / last-ball-of-over edge cases**
   - `src/engine/GameplayService.ts` (lines 125–136) still runs `swapBatters()` and `selectBestBowler()` when the 10th wicket falls on ball 6 of an over, and `!GameState.allOut.value` prevents recording a wicket-maiden on the final ball of an innings.

9. **Test 4th-innings UI gaps**
   - Chase Summary Bar in `src/components/Scoreboard.tsx` (line 75) only checks `GameState.innings.value === 2`, omitting Test 4th-innings chases.
   - `WormGraph` in `Scoreboard.tsx` (line 190) and `ResultScreen.tsx` (lines 108–150) only renders innings 1 & 2, ignoring innings 3 & 4 in Test matches.

10. **Skewed / unaggregated `ResultScreen` stats**
    - `getTopPerformers(history)` (`src/components/ResultScreen.tsx`, lines 53 & 80) is called twice per render and does not aggregate player stats across both innings of a Test match.
    - `getMatchDescription()` (lines 307–330) compares raw `runs` directly to `wickets * 25 + maidens * 15 - runsConceded`, heavily penalizing bowlers in high-scoring T20s while rewarding a 1/0 (25 pts) over a quick 24(10).

11. **Timeline pill animation key bug**
    - `src/components/Scoreboard.tsx` (lines 165–166) uses `key={i}` on a prepended array (`[visual, ...timeline]`), preventing clean entry animations for new balls.

12. **`WormGraph` responsiveness & accessibility**
    - Fixed `w-[750px]` (`src/components/WormGraph.tsx`, line 102) overflows mobile viewports.
    - Nested `role="button"` elements (lines 97–124) create invalid ARIA structure.
    - Hardcoded `<filter id="shadow">` (line 260) risks duplicate SVG IDs.

13. **Broken Tailwind class & asset path issues**
    - `src/components/Scoreboard.tsx` (line 87) uses `hidden xs:inline`, but no `xs` breakpoint is configured in `tailwind.config.js`.
    - `index.html` (line 12) uses root-relative `href="/favicon.svg"` instead of `./favicon.svg`, breaking on the GitHub Pages subpath (`/cricfuzz/`).
    - `index.html` (line 7) sets `maximum-scale=1.0, user-scalable=no`, blocking pinch-to-zoom.

14. **Displayed batting mindset lags behind phase aggression**
    - `src/engine/SimulationEngine.ts` (lines 69–74) sets `GameState.currentMindset.value` before multiplying `aggFactor` by `activePhase.agg` (line 101).

---

## 2. Dead Code & Simulation Realism Gaps

- **Unreachable commentary pools:** `SimulationEngine.ts` (lines 179–199) never generates `lbw`, `runout`, or non-wicket `edge` fours. `commentaryTemplates.deathOvers` is unused. `newBatter` hardcodes `{style}` to `"aggressive"` (`CommentaryEngine.ts`, line 142).
- **`closeGame` commentary trigger:** `CommentaryEngine.ts` (lines 31–40) duplicates `formatConfigs[format].balls`, does not guard `target - score > 0`, and treats Tests identically to limited-overs finishes.
- **Empty branch:** `SimulationEngine.ts` (lines 174–177) contains an empty `if (style === "Spin" && outcome.shotType === "pull")` block.
- **Scoring model gaps:** `weights[2]` (doubles) is never scaled by format/phase/skill/economy; no triples (`3`) or extras (wides, no-balls, byes, leg-byes).
- **Squad/order realism:**
  - `MatchSetupService.ts` (lines 63–72) sorts batters strictly by `battingSkill` rather than preserving role/opening order.
  - `public/teams/nz.json` and `public/teams/wi.json` have `0` `WicketKeeper`s in their `t20` rosters.
  - `StatsEngine.calculateWinProbability()` (lines 42–58) applies a single T20/ODI RRR heuristic to Test matches and can divide by zero when `ballsLeft === 0`.

---

## 3. Code Quality & Architecture

- **Duplicated helpers:**
  - `getLuminance` / `isDark` / `isDarkColor` exist in both `src/utils/index.ts` (threshold `< 40`) and `src/utils/colorUtils.ts` (threshold `< 45`, handles 3-digit hex).
  - Overs formatting (`Math.floor(balls / 6).${balls % 6}`) is copy-pasted across components and engines.
  - Team metadata is duplicated across `ConfigScreen.tsx` (lines 40–51) and `getTeamFlag()` (`src/utils/index.ts`, lines 5–21, which also lists `sa` and `pak` with no JSON files).
- **Testability / purity:** `SimulationEngine.simulateBall()` reads and mutates `GameState` directly and calls `Math.random()` internally instead of accepting context + injectable RNG.
- **Folder drift:** `src/domain/`, `src/infra/`, and `src/ui/` are empty placeholder directories with only 2-line READMEs.
- **Leftover debug log:** `MatchController.ts` (line 66) logs `🔥 Match Winners (Boosted): ...` to the console.

---

## 4. Testing, CI/CD & Repo Hygiene

- **Stub tests only:** `src/test/unit/example.test.ts` (`expect(true).toBe(true)`) and `src/test/e2e/example.spec.ts` (title check) do not test any engine logic or UI flows despite 36 historical regressions in `REGRESSIONS.md`.
- **Broken `Makefile` scripts:** `Makefile` (lines 17–29) runs `pnpm lint` and `pnpm typecheck`, neither of which exists in `package.json`.
- **Pre-push mutates files:** `.husky/pre-push` runs `pnpm check` (`biome check --write .`) instead of a read-only check.
- **CI skips verification:** `.github/workflows/deploy.yml` runs only `pnpm build` with no typecheck, lint, unit tests, or E2E tests.
- **Duplicate/oversized public assets:** `apple-touch-icon.png`, `favicon.ico`, `pwa-192x192.png`, and `pwa-512x512.png` in `public/` are all identical 441,623-byte files (~1.7 MB total). `mask-icon.svg` referenced in `vite.config.js` (line 10) does not exist.
- **Config & hygiene issues:**
  - `package.json` lists both `@biomejs/biome` (`^2.3.10`) and deprecated `biome` (`^0.3.3`); running `./node_modules/.bin/biome` actually invokes legacy `biome@0.3.3` instead of `@biomejs/biome`.
  - `tailwind.config.js` (lines 1–17) has an unrelated `"IBM Confidential / Property of IBM"` header in an MIT-licensed repo.
  - `playwright-report/index.html` and `test-results/.last-run.json` are tracked in git and missing from `.gitignore`.
  - `docs/02-design.md` is empty, and `DEVELOPMENT.md` references `npm` instead of `pnpm`.

---

## 5. Findings from Local Batch Simulation (83 Matches / 180 Innings)

Discovered via headless local simulation after applying P0 fixes (`50` T20, `20` ODI, `10` Test + 3 verbose matches):

1. **ODI scoring is heavily under-tuned**
   - Average ODI innings: `184.1 / 7.5` in `47.9` overs (run rate `3.84`, `~4.8` maidens/innings).
   - Average T20 innings: `194.5 / 6.7` in `19.1` overs (run rate `10.18`, `~0.06` maidens/innings).
   - A 50-over ODI currently produces *fewer* total runs than a 20-over T20, largely due to `ODI.dotMod: 1.5`, `boundaryMod: 0.75`, and `aggMod: 0.8`.

2. **Test innings run excessively long**
   - Average Test innings: `388.1 / 9.3` in `164.1` overs (run rate `2.37`, `~27` maidens/innings).
   - A 4-innings Test averages `~656` overs (compared to `~450` overs in a 5-day Test match).

3. **`closeGame` commentary replaces event description**
   - In `CommentaryEngine.getCommentary()` (lines 38–40), returning a `closeGame` line early replaces the ball's actual shot/wicket text (e.g., `[49.5 four] Heart rates are peaking! We are heading for a grandstand finish.` omits that a four was hit).

4. **Duplicate 3rd innings in `GameState.history` on Test innings victory**
   - In `MatchController.ts`, `switchInnings()` pushed the 3rd-innings history entry (line 128) and then called `this.endMatch(...)` when `lead < 0` (line 153). `endMatch()` unconditionally pushed the same innings entry a second time (line 238), duplicating innings 3 as a phantom 4th innings on the result screen and double-counting its stats in top performers / MoM.
