import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattingEngine } from "../../engine/BattingEngine";
import { BowlingEngine } from "../../engine/BowlingEngine";
import { CommentaryEngine } from "../../engine/CommentaryEngine";
import { GameEngine } from "../../engine/GameEngine";
import { GameplayService } from "../../engine/GameplayService";
import {
	ballsRemaining,
	currentOver,
	GameState,
	requiredRunRate,
	resetMatchState,
	testPosition,
} from "../../engine/GameState";
import { MatchSetupService } from "../../engine/MatchSetupService";
import {
	type BallOutcome,
	SimulationEngine,
} from "../../engine/SimulationEngine";
import { StatsEngine } from "../../engine/StatsEngine";
import type { Player, TeamData } from "../../types";

function makePlayer(
	name: string,
	role: Player["role"],
	battingSkill: number,
	bowlingSkill: number,
	bowlingStyle: "Pace" | "Spin" = "Pace",
): Player {
	return {
		name,
		role,
		battingSkill,
		bowlingSkill,
		bowlingStyle,
		aggression: 80,
		economy: 7.5,
		batStats: {
			runs: 0,
			balls: 0,
			fours: 0,
			sixes: 0,
			entered: false,
			out: false,
		},
		bowlStats: { runsConceded: 0, wicketsTaken: 0, maidens: 0, balls: 0 },
	};
}

function makeTeam(id: string, name: string, color: string): TeamData {
	const squad: Player[] = [
		makePlayer(`${name} Opener 1`, "Batter", 92, 10, "Pace"),
		makePlayer(`${name} Opener 2`, "Batter", 90, 10, "Pace"),
		makePlayer(`${name} Bat 3`, "Batter", 88, 15, "Pace"),
		makePlayer(`${name} WK`, "WicketKeeper", 84, 5, "Pace"),
		makePlayer(`${name} Bat 5`, "Batter", 82, 20, "Spin"),
		makePlayer(`${name} AR 1`, "All-Rounder", 78, 82, "Pace"),
		makePlayer(`${name} AR 2`, "All-Rounder", 74, 84, "Spin"),
		makePlayer(`${name} Bowl 1`, "Bowler", 40, 92, "Pace"),
		makePlayer(`${name} Bowl 2`, "Bowler", 35, 90, "Pace"),
		makePlayer(`${name} Bowl 3`, "Bowler", 30, 88, "Spin"),
		makePlayer(`${name} Bowl 4`, "Bowler", 25, 86, "Spin"),
	];
	return { id, name, color, rosters: { t20: squad, odi: squad, test: squad } };
}

function seedTeams(engine: GameEngine, format: "T20" | "ODI" | "TEST" = "T20") {
	GameState.format.value = format;
	GameState.teams.team1Data.value = makeTeam("t1", "Alpha", "#112233");
	GameState.teams.team2Data.value = makeTeam("t2", "Beta", "#ddaa00");
	GameState.teams.team1Name.value = "Alpha";
	GameState.teams.team2Name.value = "Beta";
	engine.match.selectRoster(format);
	engine.match.performToss(1);
}

describe("CommentaryEngine", () => {
	it("attributes maiden overs to the bowler and never falls back to 'The batter'", () => {
		const engine = new CommentaryEngine();
		for (let i = 0; i < 40; i++) {
			const withName = engine.getMaidenCommentary("Jasprit Bumrah");
			expect(withName).not.toMatch(/\{bowler\}/);
			expect(withName).not.toMatch(/The batter/i);

			const withoutName = engine.getMaidenCommentary();
			expect(withoutName).not.toMatch(/\{bowler\}/);
			expect(withoutName).not.toMatch(/The batter/i);
		}
	});

	it("leaves no unresolved placeholders across commentary helpers", () => {
		const engine = new CommentaryEngine();
		const outcome: BallOutcome = {
			runs: 4,
			isWicket: false,
			shotType: "drive",
			deliveryType: "full",
			timing: "perfect",
		};
		for (let i = 0; i < 20; i++) {
			const line = engine.getCommentary(outcome, "Pat Cummins", "Virat Kohli");
			expect(line).toBeTruthy();
			expect(line).not.toMatch(/\{[^}]+\}/);
		}
		expect(engine.getMilestoneCommentary("fifty", "Virat Kohli")).not.toMatch(
			/\{[^}]+\}/,
		);
		expect(engine.getMilestoneCommentary("century", "Virat Kohli")).not.toMatch(
			/\{[^}]+\}/,
		);
		expect(engine.getNewBatterCommentary("Joe Root")).not.toMatch(/\{[^}]+\}/);
	});
});

describe("BowlingEngine & StatsEngine", () => {
	beforeEach(() => {
		resetMatchState();
		GameState.format.value = "T20";
	});

	it.each([
		["T20", 3, 1],
		["ODI", 6, 2],
		["TEST", 8, 2],
	] as const)(
		"%s applies minimum rest, fatigue and recovery",
		(format, maxOvers, restOvers) => {
			GameState.format.value = format;
			const bowling = new BowlingEngine();
			const player = makePlayer("Quick", "Bowler", 20, 85);
			for (let over = 1; over <= maxOvers; over++) {
				bowling.updateSpells(player.name);
				expect(bowling.getSelectionScore(player, player.name)).toBe(-1);
				bowling.updateSpells("Other");
				if (restOvers === 2) {
					expect(bowling.getSelectionScore(player, "Other")).toBe(0);
					bowling.updateSpells("Third");
				}
				const score = bowling.getSelectionScore(
					player,
					restOvers === 1 ? "Other" : "Third",
				);
				if (over < maxOvers) expect(score).toBeGreaterThan(1);
				else expect(score).toBe(1);
			}
			if (restOvers === 1) bowling.updateSpells("Third");
			expect(bowling.getSpellStatus(player.name).currentSpellBalls).toBe(
				maxOvers * 6,
			);
			bowling.updateSpells("Other");
			expect(bowling.getSpellStatus(player.name).currentSpellBalls).toBe(0);
			expect(bowling.getSelectionScore(player, "Other")).toBeGreaterThan(1);
		},
	);

	it("includes T20 over 15 (16th over) in middle overs phase", () => {
		const engine = new BowlingEngine();
		const pacer = makePlayer("Pacer", "Bowler", 30, 80, "Pace");
		const spinner = makePlayer("Spinner", "Bowler", 30, 80, "Spin");
		const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0);

		GameState.balls.value = 15 * 6; // Over index 15
		const spinScore = engine.getSelectionScore(spinner, "");
		const paceScore = engine.getSelectionScore(pacer, "");
		expect(spinScore).toBeGreaterThan(paceScore);

		GameState.balls.value = 16 * 6; // Over index 16 (death)
		const deathSpin = engine.getSelectionScore(spinner, "");
		const deathPace = engine.getSelectionScore(pacer, "");
		expect(deathPace).toBeGreaterThan(deathSpin);

		randomSpy.mockRestore();
	});

	it("precomputes bowler selection scores once per candidate (no sort-time jitter)", () => {
		const stats = new StatsEngine();
		const squad = makeTeam("t1", "Alpha", "#000").rosters?.t20 ?? [];
		GameState.bowlingSquad.value = squad;
		GameState.bowler.value = "";
		const spy = vi.spyOn(stats.bowlingEngine, "getSelectionScore");

		stats.selectBestBowler();

		const eligibleCount = squad.filter(
			(p) => p.role === "Bowler" || p.role === "All-Rounder",
		).length;
		expect(spy).toHaveBeenCalledTimes(eligibleCount);
		spy.mockRestore();
	});

	it("favours easy chases without declaring a win early", () => {
		const stats = new StatsEngine();
		GameState.innings.value = 2;
		GameState.target.value = 178;
		GameState.score.value = 174;
		function chance(ballsLeft: number, wicketsLeft: number) {
			GameState.balls.value = 120 - ballsLeft;
			GameState.wickets.value = 10 - wicketsLeft;
			stats.calculateWinProbability();
			return GameState.winProbability.value;
		}
		const before = chance(18, 6);
		const after = chance(16, 5);
		expect(before).toBeLessThan(100);
		expect(after).toBeLessThanOrEqual(before);
		expect(after).toBeGreaterThan(90);
		expect(chance(16, 1)).toBeLessThan(after);
		expect(chance(1, 5)).toBeLessThan(50);
		expect(chance(0, 5)).toBe(0);
		GameState.score.value = 178;
		expect(chance(0, 5)).toBe(100);
	});

	it("guards winProbability when ballsLeft reaches 0 in a Test match", () => {
		const stats = new StatsEngine();
		GameState.format.value = "TEST";
		GameState.innings.value = 4;
		GameState.target.value = 250;
		GameState.score.value = 200;
		GameState.balls.value = GameState.formatConfigs.TEST.balls;

		stats.calculateWinProbability();
		expect(GameState.winProbability.value).toBe(0);
	});
});

describe("GameplayService end-of-over & Test endings", () => {
	beforeEach(() => {
		resetMatchState();
		GameState.format.value = "T20";
	});

	it("records a wicket-maiden on ball 6 of the 10th wicket and skips bowler rotation", () => {
		const stats = new StatsEngine();
		const commentary = new CommentaryEngine();
		const added: { text: string; type: string }[] = [];
		const endMatch = vi.fn();
		const switchInnings = vi.fn();

		const service = new GameplayService(
			stats,
			commentary,
			(text, type) => {
				if (text) added.push({ text, type });
			},
			endMatch,
			switchInnings,
		);

		const batTeam = makeTeam("t1", "Alpha", "#111").rosters?.t20 ?? [];
		const bowlTeam = makeTeam("t2", "Beta", "#222").rosters?.t20 ?? [];
		GameState.battingSquad.value = batTeam;
		GameState.bowlingSquad.value = bowlTeam;
		GameState.striker.value = batTeam[9];
		GameState.nonStriker.value = batTeam[10];
		GameState.nextBatterIndex.value = batTeam.length; // Next wicket is all out
		GameState.bowler.value = bowlTeam[7].name;
		GameState.balls.value = 5;
		GameState.wickets.value = 9;
		GameState.overRuns.value = 0;

		const swapSpy = vi.spyOn(service, "swapBatters");
		const selectSpy = vi.spyOn(stats, "selectBestBowler");

		service.processOutcome({
			runs: 0,
			isWicket: true,
			wicketType: "bowled",
			shotType: "defense",
			deliveryType: "yorker",
			timing: "missed",
		});

		expect(GameState.allOut.value).toBe(true);
		expect(bowlTeam[7].bowlStats.maidens).toBe(1);
		expect(added.some((e) => e.type === "maiden")).toBe(true);
		expect(swapSpy).not.toHaveBeenCalled();
		expect(selectSpy).not.toHaveBeenCalled();
	});

	it("handles Test 4th innings tie, draw, and wicket victory", () => {
		const stats = new StatsEngine();
		const commentary = new CommentaryEngine();
		const endMatch = vi.fn();
		const service = new GameplayService(
			stats,
			commentary,
			() => {},
			endMatch,
			() => {},
		);

		GameState.format.value = "TEST";
		GameState.innings.value = 4;
		GameState.battingTeamName.value = "Alpha";
		GameState.bowlingTeamName.value = "Beta";
		GameState.target.value = 200;

		// Tie (all out at target - 1)
		GameState.score.value = 199;
		GameState.wickets.value = 10;
		GameState.allOut.value = true;
		service.checkGameStatus(() => {});
		expect(endMatch).toHaveBeenLastCalledWith("MATCH TIED!");

		// Draw (balls exhausted at target - 1 with wickets in hand)
		GameState.wickets.value = 7;
		GameState.allOut.value = false;
		GameState.balls.value = GameState.formatConfigs.TEST.balls;
		service.checkGameStatus(() => {});
		expect(endMatch).toHaveBeenLastCalledWith("MATCH DRAWN!");

		// Chase victory
		GameState.score.value = 200;
		GameState.wickets.value = 4;
		GameState.balls.value = 300;
		service.checkGameStatus(() => {});
		expect(endMatch).toHaveBeenLastCalledWith("Alpha WINS by 6 wickets!");
	});
});

describe("SimulationEngine mindset & determinism", () => {
	it("updates currentMindset after applying active phase aggression modifier", () => {
		resetMatchState();
		GameState.format.value = "T20";
		GameState.balls.value = 17 * 6; // Death overs (phase agg = 1.4)
		GameState.wickets.value = 2;

		const sim = new SimulationEngine();
		const batter = makePlayer("Hitter", "Batter", 90, 10, "Pace");
		batter.aggression = 75;
		batter.batStats.balls = 20;
		const bowler = makePlayer("Bowler", "Bowler", 30, 85, "Pace");

		sim.simulateBall(batter, bowler);
		expect(GameState.currentMindset.value).toBe("Attacking");
	});

	it("uses fresh defaults for partial contexts even during a live chase", () => {
		resetMatchState();
		const sim = new SimulationEngine();
		const batter = makePlayer("Opener", "Batter", 85, 10);
		const bowler = makePlayer("Quick", "Bowler", 25, 90);
		const sample = (ctx: Parameters<SimulationEngine["simulateBall"]>[2]) =>
			Array.from({ length: 100 }, (_, i) =>
				sim.simulateBall(batter, bowler, ctx, () => (i + 0.5) / 100),
			);
		const expected = sample({
			format: "T20",
			pitch: "Balanced",
			innings: 1,
			balls: 0,
			wickets: 0,
			target: null,
			score: 0,
		});
		GameState.format.value = "TEST";
		GameState.pitch.value = "Green";
		GameState.balls.value = 2699;
		GameState.innings.value = 4;
		GameState.wickets.value = 9;
		GameState.target.value = 200;
		GameState.score.value = 180;
		GameState.freeHit.value = true;
		expect(sample({})).toEqual(expected);
		expect(sample({ format: "T20" })).toEqual(expected);
		resetMatchState();
	});

	it("supports pure deterministic simulation via injected context and RNG", () => {
		resetMatchState();
		GameState.currentMindset.value = "Defensive";

		const sim = new SimulationEngine();
		const batter = makePlayer("Batter", "Batter", 88, 10, "Pace");
		const bowler = makePlayer("Bowler", "Bowler", 30, 85, "Pace");
		const ctx = {
			format: "ODI" as const,
			pitch: "Flat" as const,
			wickets: 1,
			balls: 120,
			innings: 1,
			target: null,
			score: 100,
		};

		const a = sim.simulateBall(batter, bowler, ctx, () => 0.42);
		const b = sim.simulateBall(batter, bowler, ctx, () => 0.42);
		expect(a).toEqual(b);
		// Does not mutate global mindset when explicit context is supplied
		expect(GameState.currentMindset.value).toBe("Defensive");
	});
});

describe("GameEngine & MatchController lifecycle", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		resetMatchState();
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it("prevents duplicate timers on rapid Pause/Resume and clears result timer on reset", () => {
		vi.spyOn(console, "log").mockImplementation(() => {});
		const engine = new GameEngine();
		seedTeams(engine, "T20");
		engine.startMatch("t1", "t2");

		for (let i = 0; i < 8; i++) {
			engine.stopMatch();
			engine.resumeMatch();
		}
		expect(vi.getTimerCount()).toBe(1);

		engine.stopMatch();
		engine.match.endMatch("Alpha WINS!");
		expect(vi.getTimerCount()).toBe(1);

		engine.resetToConfig();
		expect(vi.getTimerCount()).toBe(0);
		expect(GameState.view.value).toBe("config");
		expect(GameState.bowler.value).toBe("");
		expect(GameState.lastEvent.value).toBeNull();
	});

	it("does not duplicate innings 3 in history on a Test innings victory", () => {
		const engine = new GameEngine();
		seedTeams(engine, "TEST");
		const team1 = GameState.teams.team1Name.value;
		const team2 = GameState.teams.team2Name.value;

		// Simulate state at the end of innings 3 where battingFirst trails
		GameState.history.value = [
			{
				team: team1,
				score: 180,
				wickets: 10,
				extras: { Wd: 0, Nb: 0, B: 0, Lb: 0 },
				overs: 300,
				batting: [],
				bowling: [],
				timeline: [],
			},
			{
				team: team2,
				score: 450,
				wickets: 10,
				extras: { Wd: 0, Nb: 0, B: 0, Lb: 0 },
				overs: 600,
				batting: [],
				bowling: [],
				timeline: [],
			},
		];
		GameState.totalTeam1Score.value = 180;
		GameState.totalTeam2Score.value = 450;
		GameState.innings.value = 3;
		GameState.battingTeamName.value = team1;
		GameState.bowlingTeamName.value = team2;
		GameState.score.value = 200;
		GameState.wickets.value = 10;

		engine.match.switchInnings(() => {});

		expect(GameState.history.value).toHaveLength(3);
		expect(GameState.matchResult.value).toBe(
			`${team2} WINS by an innings and 70 runs!`,
		);
		engine.stopMatch();
	});

	it("clones fresh rosters on rematch so player boosts never compound", () => {
		vi.spyOn(console, "log").mockImplementation(() => {});
		const engine = new GameEngine();
		seedTeams(engine, "T20");
		const baseAgg = new Map(
			(GameState.teams.team1Data.value?.rosters?.t20 ?? []).map((p) => [
				p.name,
				p.aggression ?? 0,
			]),
		);

		engine.startMatch("t1", "t2");
		for (let i = 0; i < 5; i++) {
			engine.rematch();
		}

		const players = GameState.teams.team1.value?.players ?? [];
		const boosted = players.filter(
			(p) => (p.aggression ?? 0) > (baseAgg.get(p.name) ?? 0) * 1.05,
		);
		expect(boosted.length).toBeLessThanOrEqual(1);
		expect(vi.getTimerCount()).toBe(1);
		engine.stopMatch();
	});
});

describe("MatchSetupService error propagation", () => {
	it("rethrows fetch errors instead of setting matchResult", async () => {
		resetMatchState();
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(new Response("Not Found", { status: 404 })),
		);

		const service = new MatchSetupService(
			new StatsEngine(),
			new CommentaryEngine(),
		);
		await expect(service.loadTeams("missing", "aus")).rejects.toThrow(
			/Failed to load team/,
		);
		expect(GameState.matchResult.value).toBeNull();

		consoleSpy.mockRestore();
		vi.unstubAllGlobals();
	});
});

describe("Scoring and innings transitions", () => {
	let engine: GameEngine;
	const ball: BallOutcome = {
		runs: 0,
		isWicket: false,
		shotType: "defense",
		deliveryType: "length",
		timing: "average",
	};
	beforeEach(() => {
		vi.useFakeTimers();
		resetMatchState();
		engine = new GameEngine();
		seedTeams(engine, "TEST");
	});
	afterEach(() => {
		engine.resetToConfig();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});
	function finish(score: number, balls = 300) {
		GameState.score.value = score;
		GameState.balls.value = balls;
		GameState.wickets.value = 10;
		engine.match.checkGameStatus(() => {});
	}
	it.each([
		["T20", 1, 119, null, 1],
		["ODI", 2, 35, 3, 3],
		["TEST", 4, 40, 1, 1],
		["TEST", 3, 2699, null, 3],
	] as const)(
		"keeps the finishing striker in %s innings %i",
		(format, innings, balls, target, runs) => {
			GameState.format.value = format;
			GameState.innings.value = innings;
			GameState.balls.value = balls;
			GameState.target.value = target;
			const striker = GameState.striker.value;
			const select = vi.spyOn(engine.stats, "selectBestBowler");
			engine.match.processOutcome({ ...ball, runs });
			expect(GameState.striker.value).toBe(striker);
			expect(select).not.toHaveBeenCalled();
		},
	);
	it("distinguishes a zero-ball non-striker from unused players on a winning wide", () => {
		GameState.innings.value = 4;
		GameState.target.value = 1;
		engine.match.processOutcome({ ...ball, runs: 1, extra: "Wd" });
		engine.match.checkGameStatus(() => {});
		const { batting, timeline } = GameState.history.value[0];
		expect(timeline).toEqual([{ over: 0, score: 1, wickets: 0 }]);
		expect(batting.filter((p) => p.batStats.entered)).toEqual(
			batting.slice(0, 2),
		);
		expect(batting[1].batStats.balls).toBe(0);
	});

	it.each([0, 4, 6])(
		"varies consecutive %i-run calls even with a constant random source",
		(runs) => {
			vi.spyOn(Math, "random").mockReturnValue(0);
			const call = () =>
				engine.commentary.getCommentary({ ...ball, runs }, "Bowler", "Striker");
			const first = call();
			expect(call()).not.toEqual(first);
		},
	);
	it("plots a winning four at 17.3 halfway between 17 and 18", () => {
		GameState.format.value = "T20";
		GameState.innings.value = 2;
		GameState.target.value = 178;
		GameState.score.value = 174;
		GameState.balls.value = 104;
		GameState.wickets.value = 5;
		engine.match.processOutcome({ ...ball, runs: 4 });
		expect(GameState.inningsTimeline.value.at(-1)).toEqual({
			over: 17.5,
			score: 178,
			wickets: 5,
		});
	});
	it("gives commentary entries unique IDs even with a frozen clock and constant randomness", () => {
		vi.spyOn(Math, "random").mockReturnValue(0.999);
		engine.match.processOutcome(ball);
		engine.match.processOutcome(ball);
		const ids = GameState.commentary.value.map((entry) => entry.id);
		expect(ids.length).toBeGreaterThanOrEqual(2);
		expect(new Set(ids).size).toBe(ids.length);
	});
	it("displays six completed overs while retaining the delivery label", () => {
		GameState.balls.value = 35;
		expect(currentOver.value).toBe("5.5");
		engine.match.processOutcome({ ...ball, runs: 2 });
		expect(currentOver.value).toBe("6.0");
		expect(GameState.commentary.value[0].over).toBe("5.6");
		engine.match.processOutcome({ ...ball, runs: 1, extra: "Wd" });
		expect(currentOver.value).toBe("6.0");
		expect(GameState.commentary.value[0].over).toBe("6.1");
	});
	it("keeps the required rate at zero after passing the target", () => {
		GameState.format.value = "T20";
		GameState.innings.value = 2;
		GameState.target.value = 213;
		GameState.score.value = 212;
		GameState.balls.value = 108;
		engine.match.processOutcome({ ...ball, runs: 4 });
		engine.match.checkGameStatus(() => {});
		expect(requiredRunRate.value).toBe("0.00");
		expect(GameState.matchResult.value).toContain("WINS");
	});
	it("rotates on an ordinary single and retains strike on a sixth-ball single", () => {
		const partner = GameState.nonStriker.value;
		engine.match.processOutcome({ ...ball, runs: 1 });
		expect(GameState.striker.value).toBe(partner);
		GameState.balls.value = 5;
		engine.match.processOutcome({ ...ball, runs: 1 });
		expect(GameState.striker.value).toBe(partner);
	});

	it("reports the aggregate lead and shared time in the third innings", () => {
		finish(350);
		finish(251);
		GameState.score.value = 37;
		GameState.wickets.value = 1;
		expect(testPosition.value.status).toContain("lead by 136 runs");
		expect(testPosition.value.previous.map((x) => x.score)).toEqual([350, 251]);
		expect(ballsRemaining.value).toBe(2100);
	});
	it("uses the reduced clock across innings and clears it on reset", () => {
		engine.match.performToss(0);
		expect(ballsRemaining.value).toBe(134 * 6);
		finish(150, 300);
		expect(ballsRemaining.value).toBe(504);
		GameState.balls.value = 504;
		engine.match.checkGameStatus(() => {});
		expect(GameState.matchResult.value).toBe("MATCH DRAWN!");
		resetMatchState();
		expect(GameState.testOversLost.value).toBe(0);
	});
	it("allows a fourth innings win on the last ball of a reduced Test", () => {
		engine.match.performToss(0);
		finish(100, 200);
		finish(100, 200);
		finish(99, 200);
		GameState.score.value = 100;
		GameState.balls.value = 204;
		expect(ballsRemaining.value).toBe(0);
		engine.match.checkGameStatus(() => {});
		expect(GameState.matchResult.value).toContain("WINS");
	});
	it("protects wickets in a distant chase but attacks a reachable finish", () => {
		const batting = new BattingEngine();
		const aggression = (target: number, overs: number) =>
			batting.getAggressionFactor(GameState.striker.value, 3, overs, {
				format: "TEST",
				innings: 4,
				target,
				score: 0,
			});
		expect(aggression(150, 15)).toBeLessThan(aggression(60, 15));
		expect(aggression(8, 1)).toBeGreaterThan(aggression(60, 15));
	});
	it("enforces the follow-on at 200 and sets the chase from combined totals", () => {
		const first = GameState.battingTeamName.value;
		finish(450);
		const second = GameState.battingTeamName.value;
		finish(250);
		expect(testPosition.value.followingOn).toBe(true);
		expect(testPosition.value.status).toContain("trail by 200 runs");
		GameState.score.value = 200;
		expect(testPosition.value.status).toBe("Scores level");
		expect(GameState.battingTeamName.value).toBe(second);
		finish(300);
		expect(GameState.battingTeamName.value).toBe(first);
		expect(GameState.target.value).toBe(101);
		GameState.score.value = 60;
		expect(testPosition.value.lead).toBe(-40);
		expect(testPosition.value.followingOn).toBe(false);
		GameState.balls.value = 1800;
		engine.match.checkGameStatus(() => {});
		expect(GameState.matchResult.value).toBe("MATCH DRAWN!");
	});
	it("does not enforce at 199", () => {
		const first = GameState.battingTeamName.value;
		finish(449);
		finish(250);
		expect(GameState.battingTeamName.value).toBe(first);
		finish(70);
		expect(GameState.target.value).toBe(270);
	});
	it("awards an innings win after a failed follow-on", () => {
		const first = GameState.battingTeamName.value;
		finish(500);
		finish(200);
		finish(150);
		expect(GameState.matchResult.value).toBe(
			`${first} WINS by an innings and 150 runs!`,
		);
		expect(GameState.history.value).toHaveLength(3);
	});
	it("clears fatigue and cancels the delayed innings restart on reset", () => {
		const name = GameState.bowler.value;
		const bowling = engine.stats.bowlingEngine;
		bowling.updateSpells(name);
		expect(bowling.getSpellStatus(name).currentSpellBalls).toBe(6);
		const restart = vi.fn();
		engine.match.switchInnings(restart);
		expect(bowling.getSpellStatus(name).currentSpellBalls).toBe(0);
		engine.resetToConfig();
		vi.advanceTimersByTime(3000);
		expect(restart).not.toHaveBeenCalled();
	});
	it("keeps run-outs off the bowler's tally and preserves spin dismissals", () => {
		const bowler = GameState.bowlingSquad.value.find(
			(p) => p.name === GameState.bowler.value,
		);
		if (!bowler) throw Error("Missing bowler");
		bowler.bowlingStyle = "Spin";
		vi.spyOn(Math, "random").mockReturnValue(0.99);
		engine.match.processOutcome({
			...ball,
			isWicket: true,
			wicketType: "runout",
		});
		expect(GameState.wickets.value).toBe(1);
		expect(bowler.bowlStats.wicketsTaken).toBe(0);
		expect(
			GameState.commentary.value.some((c) => /stranded|run out/i.test(c.text)),
		).toBe(true);
		expect(
			engine.commentary.getCommentary(
				{ ...ball, isWicket: true, wicketType: "lbw" },
				bowler.name,
				"Batter",
			),
		).toMatch(/plumb|LBW/i);
	});
	it.each([
		[2, "two"],
		[3, "three"],
	] as const)("describes %i runs accurately", (runs, word) => {
		expect(
			engine.commentary.getCommentary({ ...ball, runs }, "Bowler", "Batter"),
		).toContain(word);
	});
	it("keeps a free hit through a wide and consumes it on a legal ball", () => {
		GameState.format.value = "ODI";
		for (const extra of ["Nb", "Wd"] as const)
			engine.match.processOutcome({ ...ball, runs: 1, extra });
		expect(GameState.freeHit.value).toBe(true);
		const bowler = GameState.bowlingSquad.value[7];
		const simulate = () =>
			engine.simulation.simulateBall(
				GameState.striker.value,
				bowler,
				undefined,
				() => 0.999,
			);
		expect(simulate().isWicket).toBe(false);
		engine.match.processOutcome(ball);
		expect(GameState.freeHit.value).toBe(false);
		expect(simulate().isWicket).toBe(true);
	});
	it("allows a maiden with byes while showing the team runs", () => {
		const bowler = GameState.bowlingSquad.value.find(
			(p) => p.name === GameState.bowler.value,
		);
		engine.match.processOutcome({ ...ball, runs: 1, extra: "B" });
		expect(GameState.overRuns.value).toBe(1);
		for (let i = 0; i < 5; i++) engine.match.processOutcome(ball);
		expect(bowler?.bowlStats.maidens).toBe(1);
	});
	it.each([
		["T20", "Wd", "Wide", "another delivery"],
		["ODI", "Nb", "No-ball", "free hit"],
		["TEST", "Nb", "No-ball", "another delivery"],
		["TEST", "Wd", "Wide", "another delivery"],
	] as const)(
		"announces a winning %s %s without promising another ball",
		(format, extra, label, next) => {
			GameState.format.value = format;
			GameState.innings.value = format === "TEST" ? 4 : 2;
			GameState.target.value = 2;
			const delivery = { ...ball, runs: 1, extra };
			engine.match.processOutcome(delivery);
			expect(GameState.commentary.value[0].text).toContain(next);
			engine.match.processOutcome(delivery);
			engine.match.checkGameStatus(() => {});
			expect(GameState.matchResult.value).toContain("WINS");
			expect(GameState.commentary.value[0].text).toBe(
				`${label}! The extra wins the match.`,
			);
		},
	);
	it("counts extras without duplicating over changes or charging byes to the bowler", () => {
		const striker = GameState.striker.value;
		const bowler = GameState.bowlingSquad.value.find(
			(p) => p.name === GameState.bowler.value,
		);
		GameState.balls.value = 6;
		for (const extra of ["Wd", "Nb"] as const)
			engine.match.processOutcome({ ...ball, runs: 1, extra });
		expect(GameState.balls.value).toBe(6);
		expect(GameState.striker.value).toBe(striker);
		expect(GameState.inningsTimeline.value).toHaveLength(0);
		expect(striker.batStats.balls).toBe(1);
		for (const extra of ["B", "Lb"] as const)
			engine.match.processOutcome({ ...ball, runs: 1, extra });
		expect(GameState.balls.value).toBe(8);
		expect(GameState.score.value).toBe(4);
		expect(striker.batStats.runs).toBe(0);
		expect(bowler?.bowlStats).toMatchObject({ balls: 2, runsConceded: 2 });
		expect(new Set(GameState.timeline.value.map((e) => e.id)).size).toBe(4);
		finish(4, 8);
		expect(GameState.history.value[0].extras).toEqual({
			Wd: 1,
			Nb: 1,
			B: 1,
			Lb: 1,
		});
		expect(GameState.extras.value.Wd).toBe(0);
	});
});

describe("precomputed batting matchups", () => {
	it.each(["T20", "ODI", "TEST"] as const)(
		"selects one profile on balanced, seaming and turning %s pitches",
		(format) => {
			const sim = new SimulationEngine();
			const batter = makePlayer("Opener", "Batter", 85, 10);
			batter.batStats.balls = 25;
			const bowler = makePlayer("Quick", "Bowler", 30, 90);
			bowler.economy = { T20: 7.76, ODI: 5.21, TEST: 3.19 }[format];
			const neutral = { boundary: 1, wicket: 1 };
			const advantage = { boundary: 1.12, wicket: 0.85 };
			const disadvantage = { boundary: 0.88, wicket: 1.15 };
			for (const pitch of ["Balanced", "Green", "Dusty"] as const) {
				const totals = () => {
					let boundaries = 0,
						wickets = 0;
					for (let i = 0; i < 4000; i++) {
						let step = 0;
						const ball = sim.simulateBall(
							batter,
							bowler,
							{ format, pitch },
							() => (step++ === 0 ? (i + 0.5) / 4000 : 0.5),
						);
						if (ball.isWicket) wickets++;
						if (ball.runs === 4 || ball.runs === 6) boundaries++;
					}
					return { boundaries, wickets };
				};
				bowler.bowlingStyle = "Pace";
				batter.matchups = undefined;
				const baseline = totals();
				batter.matchups = { Pace: advantage, Spin: disadvantage };
				const pace = totals();
				expect(pace.boundaries).toBeGreaterThan(baseline.boundaries);
				expect(pace.wickets).toBeLessThan(baseline.wickets);
				bowler.bowlingStyle = "Spin";
				const spin = totals();
				expect(spin.boundaries).toBeLessThan(baseline.boundaries);
				expect(spin.wickets).toBeGreaterThan(baseline.wickets);
				batter.matchups.bowlers = { Quick: neutral };
				expect(totals()).toEqual(baseline);
				bowler.bowlingStyle = undefined;
				expect(totals()).toEqual(baseline);
			}
		},
	);
});
