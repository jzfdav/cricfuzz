import { afterEach, describe, expect, it, vi } from "vitest";
import australia from "../../../public/teams/aus.json";
import england from "../../../public/teams/eng.json";
import india from "../../../public/teams/ind.json";
import {
	bilateral,
	type Competition,
	leaders,
	type MatchResult,
	type Outcome,
	recordResult,
	seriesSummary,
} from "../../engine/Competition";
import { GameEngine } from "../../engine/GameEngine";
import { GameState } from "../../engine/GameState";
import { liveSnapshot, restoreLive } from "../../engine/LiveMatch";
import type { TeamData } from "../../types";

const teams = [india, australia, england] as unknown as TeamData[];
const pair = [india.name, australia.name] as const;
function result(outcome: Outcome): MatchResult {
	return {
		teams: [teams[0], teams[1]],
		format: "TEST",
		history: [],
		outcome,
		message: "",
		conditions: "",
		oversLost: 0,
		toss: "",
	};
}
function play(...outcomes: Outcome[]) {
	let series = bilateral(pair, "TEST", "neutral", 3);
	for (const [index, outcome] of outcomes.entries())
		series = recordResult(series, series.fixtures[index], result(outcome));
	return series;
}
describe("bilateral schedule", () => {
	const win = { winner: india.name },
		loss = { winner: australia.name };
	it("clinches only when the lead exceeds the remaining games", () => {
		expect(seriesSummary(play(win))).toMatchObject({
			status: "India lead",
			remaining: 2,
		});
		expect(seriesSummary(play(win, "draw"))).toMatchObject({
			status: "India lead",
			draws: 1,
		});
		expect(seriesSummary(play(loss, loss))).toMatchObject({
			status: "Australia clinched the series",
			remaining: 1,
		});
		expect(seriesSummary(play(loss, loss, win))).toMatchObject({
			status: "Australia won the series",
			remaining: 0,
			a: 1,
			b: 2,
		});
	});
	it("keeps ties and draws separate", () => {
		expect(seriesSummary(play("tie", "draw", "draw"))).toMatchObject({
			status: "Series drawn",
			ties: 1,
			draws: 2,
			a: 0,
			b: 0,
		});
		expect(seriesSummary(play(win, "draw", loss)).status).toBe("Series drawn");
	});
	it("rejects duplicate results and unrelated winners", () => {
		const series = play(win);
		expect(() =>
			recordResult(series, series.fixtures[0], result(win)),
		).toThrow();
		expect(() =>
			recordResult(
				series,
				series.fixtures[1],
				result({ winner: england.name }),
			),
		).toThrow();
	});
});
describe("fixture runner", () => {
	const engine = new GameEngine();
	afterEach(() => {
		engine.resetToConfig();
		vi.useRealTimers();
	});
	it("restores a Test after an innings change with its clock, active batters and bowling spells", () => {
		vi.useFakeTimers();
		const fixture = bilateral(pair, "TEST", "IND", 2).fixtures[0];
		engine.prepareFixture(fixture, teams);
		engine.startMatch(null, null);
		engine.stopMatch();
		engine.match.switchInnings(() => {});
		engine.stopMatch();
		for (let i = 0; i < 16; i++) engine.playBall();
		const snapshot = structuredClone(liveSnapshot(engine));
		const expected = structuredClone(snapshot);
		engine.resetToConfig();
		restoreLive(engine, snapshot, teams);
		expect(GameState.isRunning.value).toBe(false);
		expect(GameState.innings.value).toBe(2);
		expect(GameState.battingSquad.value).toContain(GameState.striker.value);
		expect(liveSnapshot(engine)).toEqual(expected);
		const result = engine.finishMatch();
		expect(result.history[0]).toEqual(expected.values.history[0]);
		expect(result.history[1].score).toBeGreaterThanOrEqual(
			expected.values.score,
		);
	});
	it.each(["T20", "ODI", "TEST"] as const)(
		"runs consecutive %s fixtures with different opponents and no pending timers",
		(format) => {
			vi.useFakeTimers();
			const [first, second] = bilateral(pair, format, "IND", 2).fixtures;
			let competition: Competition = {
				teams: teams.map((t) => t.name),
				fixtures: [first, { ...second, teams: [england.name, india.name] }],
			};
			engine.prepareFixture(first, teams);
			engine.startMatch(null, null);
			const initial = engine.finishMatch();
			competition = recordResult(competition, first, initial);
			const snapshot = structuredClone(initial);
			engine.prepareFixture(competition.fixtures[1], teams);
			expect(GameState.venue.value).toBe("IND");
			expect(GameState.history.value).toHaveLength(0);
			const last = engine.finishMatch();
			expect(last.teams.map((t) => t.name)).toEqual([england.name, india.name]);
			competition = recordResult(competition, competition.fixtures[1], last);
			expect(competition.fixtures[0].result).toEqual(snapshot);
			expect(vi.getTimerCount()).toBe(0);
			const { runs, wickets } = leaders(competition);
			expect(runs.length).toBe(3);
			expect(wickets.length).toBe(3);
			for (const [key, count] of runs) {
				const [player, team] = key.split(" · ");
				expect(count).toBe(
					[...initial.history, ...last.history]
						.filter((h) => h.team === team)
						.reduce(
							(sum, h) =>
								sum +
								(h.batting.find((p) => p.name === player)?.batStats.runs ?? 0),
							0,
						),
				);
			}
		},
	);
});
