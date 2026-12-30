import type { Extras, Player } from "../types";
import { clamp } from "../utils";
import { BattingEngine } from "./BattingEngine";
import { economyFactor } from "./Economy";
import {
	ballsRemaining,
	type FormatType,
	GameState,
	type PitchType,
} from "./GameState";

export interface SimulationContext {
	format: FormatType;
	pitch: PitchType;
	wickets: number;
	balls: number;
	priorBalls?: number;
	freeHit?: boolean;
	innings: number;
	target: number | null;
	score: number;
}

export function isLegal(result: BallOutcome) {
	return result.extra !== "Wd" && result.extra !== "Nb";
}
export interface BallOutcome {
	extra?: keyof Extras;
	runs: number;
	isWicket: boolean;
	wicketType?: "bowled" | "caught" | "lbw" | "runout";
	shotType:
		| "drive"
		| "pull"
		| "cut"
		| "flick"
		| "slog"
		| "defense"
		| "leave"
		| "edge";
	deliveryType: "bouncer" | "yorker" | "length" | "full" | "slow";
	timing: "perfect" | "good" | "average" | "poor" | "edge" | "missed";
}

export class SimulationEngine {
	private battingEngine: BattingEngine;
	private baseWeights = {
		dot: 34,
		single: 30,
		double: 9,
		triple: 1,
		four: 15,
		six: 5,
		wicket: 5,
	};

	constructor() {
		this.battingEngine = new BattingEngine();
	}

	// Helper to get random item using provided RNG
	private pick<T>(arr: T[], rng: () => number): T {
		return arr[Math.floor(rng() * arr.length)];
	}

	// Simulate a single ball (accepts optional context and RNG for deterministic testing)
	simulateBall(
		striker: Player,
		bowler: Player,
		ctx?: Readonly<Partial<SimulationContext>>,
		rng: () => number = Math.random,
	): BallOutcome {
		// Only an omitted context opts into live signals. Partial contexts start a fresh innings.
		const {
			format = "T20",
			pitch = "Balanced",
			wickets: wicketsDown = 0,
			balls: ballsThrown = 0,
			innings = 1,
			target = null,
			score = 0,
			freeHit = false,
		} = ctx ?? {
			format: GameState.format.value,
			pitch: GameState.pitch.value,
			wickets: GameState.wickets.value,
			balls: GameState.balls.value,
			innings: GameState.innings.value,
			target: GameState.target.value,
			score: GameState.score.value,
			freeHit: GameState.freeHit.value,
		};
		const config = GameState.formatConfigs[format];

		// Weights: [0, 1, 2, 3, 4, 6, W]
		const weights = [
			this.baseWeights.dot,
			this.baseWeights.single,
			this.baseWeights.double,
			this.baseWeights.triple,
			this.baseWeights.four,
			this.baseWeights.six,
			this.baseWeights.wicket,
		];

		let batterSkill = striker.battingSkill || 75;
		let bowlerSkill = bowler.bowlingSkill || 75;

		const totalBalls = ctx
			? config.balls - (format === "TEST" ? (ctx.priorBalls ?? 0) : 0)
			: ballsRemaining.value + ballsThrown;
		const oversLeft = Math.max(0, (totalBalls - ballsThrown) / 6);

		let aggFactor = this.battingEngine.getAggressionFactor(
			striker,
			wicketsDown,
			oversLeft,
			{ format, innings, target, score },
		);

		// Pitch Modifiers
		if (pitch === "Flat") {
			batterSkill *= 1.1;
			bowlerSkill *= 0.9;
		} else if (pitch === "Green") {
			batterSkill *= 0.95;
			bowlerSkill *= 1.15;
		} else if (pitch === "Dusty") {
			batterSkill *= 0.9;
			bowlerSkill *= 1.1;
		}

		const skillFactor = clamp(batterSkill / 90, 0.6, 1.4);
		const bowlSkillFactor = clamp(bowlerSkill / 90, 0.6, 1.4);
		const ecoFactor = economyFactor(format, bowler.economy);

		// --- Phase Logic ---
		const currentOver = Math.floor(ballsThrown / 6);
		const phases = GameState.formatConfigs.phases[format];
		const activePhase = phases
			? phases.find((p) => currentOver >= p.start && currentOver <= p.end)
			: null;

		if (activePhase) {
			aggFactor *= activePhase.agg;
			weights[0] *= activePhase.dot; // Dot Ball
			weights[4] *= activePhase.bound; // Fours
			weights[5] *= activePhase.bound; // Sixes
			weights[6] *= activePhase.wick; // Wickets
		}
		if (!ctx) {
			GameState.currentMindset.value = this.battingEngine.getMindset(aggFactor);
		}
		// -------------------

		weights[0] *= (config.dotMod * ecoFactor) / skillFactor;
		weights[1] *= skillFactor;
		weights[2] *= skillFactor;
		weights[3] *= format === "T20" ? 0.5 : 1.0;
		weights[4] *= (config.boundaryMod * aggFactor) / ecoFactor;
		weights[5] *= (config.boundaryMod * aggFactor * 1.1) / ecoFactor;
		weights[6] *=
			(config.wicketMod * bowlSkillFactor * aggFactor) / skillFactor;

		// A named matchup already includes the style effect. Use only one profile.
		const splits = striker.matchups;
		if (splits && bowler.bowlingStyle) {
			const matchup =
				splits.bowlers?.[bowler.name] ?? splits[bowler.bowlingStyle];
			weights[4] *= matchup.boundary;
			weights[5] *= matchup.boundary;
			weights[6] *= matchup.wicket;
		}

		// Weighted Random
		const outcomes = [0, 1, 2, 3, 4, 6, "W"] as const;
		const total = weights.reduce((a, b) => a + b, 0);
		let r = rng() * total;
		let resultRaw: number | "W" = outcomes[0];

		for (let i = 0; i < weights.length; i++) {
			r -= weights[i];
			if (r <= 0) {
				resultRaw = outcomes[i];
				break;
			}
		}

		// --- Metadata Generation ---
		const outcome: BallOutcome = {
			runs: typeof resultRaw === "number" ? resultRaw : 0,
			isWicket: resultRaw === "W",
			shotType: "defense",
			deliveryType: "length",
			timing: "average",
			wicketType: undefined,
		};

		// A standalone extra adds one run. No bat runs or dismissal on this delivery.
		const chance = rng();
		if (chance < 0.04) {
			return {
				...outcome,
				runs: 1,
				isWicket: false,
				extra:
					chance < 0.02
						? "Wd"
						: chance < 0.025
							? "Nb"
							: chance < 0.032
								? "B"
								: "Lb",
			};
		}
		// Determine Delivery Type
		const randD = rng();
		const style = bowler.bowlingStyle || "Pace";

		if (style === "Spin") {
			if (randD > 0.95)
				outcome.deliveryType = "yorker"; // Faster/Arm ball
			else if (randD > 0.9)
				outcome.deliveryType = "bouncer"; // Short ball/Drag down
			else if (randD > 0.6)
				outcome.deliveryType = "full"; // Flighted
			else if (randD > 0.45)
				outcome.deliveryType = "slow"; // Slower through air
			else outcome.deliveryType = "length"; // Stock ball
		} else {
			if (randD > 0.85) outcome.deliveryType = "yorker";
			else if (randD > 0.7) outcome.deliveryType = "bouncer";
			else if (randD > 0.5) outcome.deliveryType = "full";
			else outcome.deliveryType = "length";
		}

		// Determine Shot, Timing & Dismissal Type
		if (outcome.isWicket) {
			outcome.timing = this.pick(["edge", "poor", "missed"], rng);
			outcome.shotType = this.pick(
				style === "Spin"
					? ["slog", "defense", "drive", "flick"]
					: ["slog", "defense", "drive", "pull"],
				rng,
			);

			const wRand = rng();
			if (wRand < 0.06) {
				outcome.wicketType = "runout";
			} else if (
				outcome.timing === "missed" &&
				(outcome.deliveryType === "full" ||
					outcome.deliveryType === "length") &&
				rng() < 0.45
			) {
				outcome.wicketType = "lbw";
			} else if (
				outcome.deliveryType === "yorker" ||
				outcome.timing === "missed"
			) {
				outcome.wicketType = "bowled";
			} else {
				outcome.wicketType = "caught";
			}
		} else {
			if (outcome.runs === 6) {
				outcome.timing = "perfect";
				outcome.shotType = outcome.deliveryType === "bouncer" ? "pull" : "slog";
			} else if (outcome.runs === 4) {
				if (rng() < 0.12) {
					outcome.timing = "edge";
					outcome.shotType = "edge";
				} else {
					outcome.timing = this.pick(["perfect", "good"], rng);
					if (outcome.deliveryType === "full") outcome.shotType = "drive";
					else if (outcome.deliveryType === "bouncer")
						outcome.shotType = rng() > 0.5 ? "pull" : "cut";
					else outcome.shotType = this.pick(["drive", "cut", "flick"], rng);
				}
			} else if (outcome.runs > 0) {
				outcome.timing = "good";
				outcome.shotType = this.pick(["flick", "drive", "defense"], rng);
			} else {
				outcome.timing = this.pick(["average", "good"], rng);
				outcome.shotType = "defense";
			}
		}

		if (
			format !== "TEST" &&
			freeHit &&
			outcome.isWicket &&
			outcome.wicketType !== "runout"
		) {
			outcome.isWicket = false;
			outcome.wicketType = undefined;
		}
		return outcome;
	}
}
