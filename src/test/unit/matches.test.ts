import { afterEach, expect, it, vi } from "vitest";
import australia from "../../../public/teams/aus.json";
import india from "../../../public/teams/ind.json";
import { GameEngine } from "../../engine/GameEngine";
import { GameState, resetMatchState } from "../../engine/GameState";
import type { TeamData } from "../../types";

afterEach(() => {
	vi.restoreAllMocks();
	resetMatchState();
});
it.each(["T20", "ODI", "TEST"] as const)(
	"reconciles completed %s scorecards",
	(format) => {
		let seed = 427;
		vi.spyOn(Math, "random").mockImplementation(() => {
			seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
			return seed / 2 ** 32;
		});

		for (let k = 0; k < { T20: 50, ODI: 20, TEST: 10 }[format]; k++) {
			const engine = new GameEngine();
			resetMatchState();
			GameState.format.value = format;
			GameState.teams.team1Data.value = india as unknown as TeamData;
			GameState.teams.team2Data.value = australia as unknown as TeamData;
			GameState.teams.team1Name.value = india.name;
			GameState.teams.team2Name.value = australia.name;
			engine.match.selectRoster(format);
			engine.performToss();
			expect(GameState.teams.team1.value?.players.map((p) => p.name)).toEqual(
				india.rosters[format.toLowerCase() as keyof typeof india.rosters].map(
					(p) => p.name,
				),
			);
			engine.match.startMatch(null, null, () => {});
			for (let i = 0; i < 4000 && !GameState.matchResult.value; i++)
				engine.playBall();
			engine.stopMatch();
			expect(GameState.matchResult.value).toBeTruthy();
			const history = GameState.history.value;
			expect(history.length).toBeLessThanOrEqual(
				GameState.formatConfigs[format].innings,
			);
			if (format === "TEST")
				expect(history.reduce((n, h) => n + h.overs, 0)).toBeLessThanOrEqual(
					2700,
				);
			for (const inn of history) {
				expect(inn.timeline.at(-1)).toEqual({
					over: inn.overs / 6,
					score: inn.score,
					wickets: inn.wickets,
				});
				const extras = Object.values(inn.extras).reduce((n, x) => n + x, 0);
				expect(inn.batting.reduce((n, p) => n + p.batStats.runs, extras)).toBe(
					inn.score,
				);
				expect(
					inn.bowling.reduce(
						(n, p) => n + p.bowlStats.runsConceded,
						inn.extras.B + inn.extras.Lb,
					),
				).toBe(inn.score);
				expect(inn.bowling.reduce((n, p) => n + p.bowlStats.balls, 0)).toBe(
					inn.overs,
				);
				expect(inn.batting.filter((p) => p.batStats.out)).toHaveLength(
					inn.wickets,
				);
			}
		}
	},
);
