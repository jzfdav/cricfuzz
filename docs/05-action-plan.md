# CricFuzz Action Plan

Prioritized remediation plan derived from [04-audit-findings.md](04-audit-findings.md).

---

## P0 — Critical Runtime & Correctness Fixes

Goal: Eliminate timer races, state leaks, crash/error swallowing, and broken commentary/hook rules.

- [x] **Centralize & clear all timers**
  - `GameEngine.ts`: Clear `this.timer` in `loop()` (before scheduling next tick), `stopMatch()`, `resetToConfig()`, and `rematch()`; check `if (!GameState.isRunning.value || GameState.matchResult.value) return;` after `playBall()`.
  - `MatchController.ts`: Store and clear the `switchInnings()` (2s) and `endMatch()` (3s) `setTimeout` handles via a `clearPendingTimers()` helper called on `stopMatch()`, `resetToConfig()`, `rematch()`, `switchInnings()`, and `endMatch()`.
- [x] **Reset transient state & bowling spells; clone fresh rosters on rematch**
  - `GameState.ts`: Add a `createEmptyPlayer(name)` helper and reset `bowler`, `striker`, `nonStriker`, `lastEvent`, and `currentMindset` in `resetMatchState()`.
  - `BowlingEngine.ts` / `MatchSetupService.ts` / `MatchController.ts`: Call `stats.bowlingEngine.reset()` and clear `GameState.bowler.value = ""` at the start of `performToss()` and `switchInnings()` before `selectBestBowler()`.
  - `MatchController.ts`: In `rematch()`, re-clone fresh rosters via `this.selectRoster(GameState.format.value)` (so warm-up `aggression`/`economy` boosts never accumulate), call `performToss()`, and reuse `startMatch()`.
- [x] **Fix maiden over commentary**
  - `GameplayService.ts`: Pass `GameState.bowler.value` to `this.commentary.getMaidenCommentary(...)`.
  - `CommentaryEngine.ts`: Fallback to `"the bowler"` instead of `"The batter"` when `bowlerName` is omitted.
- [x] **Propagate `loadTeams()` errors**
  - `MatchSetupService.ts`: Rethrow load/parse errors after logging instead of swallowing them into `GameState.matchResult`.
  - `ConfigScreen.tsx`: Display an inline error banner when starting fails instead of using `alert()`.
- [x] **Fix Rules of Hooks violation in `WormGraph`**
  - `WormGraph.tsx`: Move `if (!data || data.length === 0) return null;` after all `useState` and `useWormGraphScales` calls.

---

## P1 — Logic, UI Fixes & Verification Pipeline

Goal: Fix subtle gameplay/UI bugs and establish real automated checks.

- [x] **Fix `BowlingEngine` & `StatsEngine` rotation bugs**
  - Precompute `{ player, score }` pairs before sorting in `StatsEngine.selectBestBowler()` instead of calling `Math.random()` inside `.sort()`.
  - Align T20 bowling phase boundary in `BowlingEngine.ts` so over index 15 is included in middle or death phase consistently with `GameState.formatConfigs.phases.T20`.
- [x] **Fix 10th-wicket end-of-over handling**
  - `GameplayService.ts`: Allow recording a wicket-maiden on ball 6 when the 10th wicket falls after 5 dots; skip `swapBatters()` and `selectBestBowler()` when the innings has ended.
- [x] **Fix Test 4th-innings UI & WormGraph**
  - Show Chase Summary Bar in `Scoreboard.tsx` for Test 4th innings.
  - Extend `WormGraph` usage in `Scoreboard.tsx` and `ResultScreen.tsx` to support Test innings 3 & 4.
- [x] **Fix `Scoreboard`, `WormGraph`, `SimulationEngine`, and `index.html` polish items**
  - Use stable monotonic IDs instead of array index `key={i}` for `timeline` ball pills.
  - Update `GameState.currentMindset.value` after applying `activePhase.agg`.
  - Make expanded `WormGraph` modal responsive (`w-[95vw] max-w-[750px]`), remove nested `role="button"`, and generate a unique SVG filter ID.
  - Replace `hidden xs:inline` in `Scoreboard.tsx` with a valid Tailwind breakpoint.
  - Change `/favicon.svg` to `./favicon.svg` in `index.html` and allow pinch-to-zoom.
- [x] **Add unit tests & wire CI**
  - Write Vitest suites covering `GameEngine` timer lifecycle, `MatchController` rematch/innings reset & Test follow-on/tie/draw, `BowlingEngine` phase & spell rules, `GameplayService` maidens/10th-wicket, and `CommentaryEngine` (no unresolved `{placeholders}` or `"The batter"` on maidens).
  - Add `lint`, `typecheck`, and `test:run` scripts to `package.json` matching `Makefile`; make `.husky/pre-push` read-only (`biome check .`).
  - Run `typecheck`, `lint`, `test:run`, and `build` in `.github/workflows/deploy.yml` before deploying.

---

## P2 — Repo Hygiene, Maintainability & Realism

Goal: Clean up debt and deepen simulation fidelity.

- [x] **Repo hygiene & deduplication**
  - [x] Remove legacy `"biome": "^0.3.3"` from `package.json` and synchronize the lockfile.
  - [x] Remove the unrelated IBM copyright header from `tailwind.config.js`.
  - [x] Add `playwright-report/` and `test-results/` to `.gitignore` and untrack them from git.
  - [x] Resize/deduplicate the 441 KB icons in `public/` (converted disguised 1024×1024 JPEGs to real PNG/ICO: 1.77 MB → 369 KB) and remove missing `mask-icon.svg` from `vite.config.js`.
  - [x] Remove empty `src/domain/`, `src/infra/`, and `src/ui/` folders and update `DEVELOPMENT.md` to use `pnpm`.
  - [x] Consolidate `getLuminance` / `isDark` into `colorUtils.ts`, add `formatOvers(balls)`, and create `src/data/teams.ts` as single source of truth for team metadata.
  - [x] Remove `console.log("🔥 Match Winners ...")` from `MatchController.ts`.
- [x] **Simulation realism & `ResultScreen` accuracy**
  - [x] Inject optional `rng = Math.random` and read-only match context into `SimulationEngine.simulateBall()`.
  - [x] Generate `lbw`, `runout`, non-wicket `edge` fours, and triples (`3`); scale doubles with `skillFactor`.
  - [x] Wire `commentaryTemplates.deathOvers` and player-appropriate `{style}` in `newBatter` commentary; guard `closeGame` trigger against `target <= score` and Test matches, and append instead of replacing event text.
  - [x] Add `WicketKeeper` roles to `nz.json` (Devon Conway) and `wi.json` (Nicholas Pooran) T20 squads. Preserve format-specific roster order from openers through the tail.
  - [x] Improve Test match `winProbability` formula (guard `ballsLeft === 0`, account for format).
  - [x] Rebalance ODI & Test format modifiers (ODI: avg `269.1/7.6` in `45.0 ov`, RR `5.98`; Test: avg `317.7/9.1` in `102.6 ov`, RR `3.10`).
  - [x] Append `closeGame` flavor commentary to the ball's shot/wicket text instead of replacing it.
  - [x] Fix duplicate 3rd-innings history entry on Test innings victory (`endMatch(msg, recordHistory)`).
  - [x] Aggregate player stats across Test innings in `ResultScreen`, memoize `getTopPerformers(history)`, and rebalance the MoM impact formula.

## Follow-up verification

- [x] Preserve the finishing striker on odd runs when the target is reached or time expires. Keep normal strike changes and final-over maiden accounting intact.
- [x] Test minimum rest, fatigue thresholds and recovery for T20, ODI and Test bowlers. Fatigue lowers selection priority after 3, 6 and 8 overs respectively.
- [x] Isolate explicit simulation contexts from live match signals. Omitted fields default to a fresh first innings on a balanced pitch, with T20 as the default format. Omit the entire context to simulate the live match.

- [x] Keep run-outs off the bowler’s tally, preserve dismissal types against spin, and describe doubles and triples accurately.
- [x] Share 450 overs across Test innings, enforce the follow-on at 200 runs, calculate targets in either batting order, and distinguish time expiry from being bowled out.
- [x] Add standalone one-run wides, no-balls, byes and leg byes, limited-overs free hits, legal delivery counting, and scorecard breakdowns.
- [x] Replace placeholder tests with seeded match reconciliation and browser flows. Run repository-wide Biome checks and Chromium tests in CI.
- [x] Document the [engine design and simulation limits](02-design.md).

### Seeded smoke test

The India–Australia batch in `src/test/unit/matches.test.ts` uses seed 427 per format. These observations include shortened chases and replace the earlier tuning figures as a local reference. The tests assert accounting invariants, leaving scoring averages free to change.

| Format | Matches | Innings | Mean runs | Mean wickets | Runs per over |
|---|---:|---:|---:|---:|---:|
| T20 | 50 | 100 | 175.7 | 6.4 | 9.34 |
| ODI | 20 | 40 | 307.1 | 8.4 | 6.46 |
| Test | 10 | 39 | 285.8 | 9.3 | 3.13 |
