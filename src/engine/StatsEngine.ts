import type { Player } from "../types";
import { clamp } from "../utils";
import { BowlingEngine } from "./BowlingEngine";
import { ballsRemaining, GameState } from "./GameState";
import { type BallOutcome, isLegal } from "./SimulationEngine";

export class StatsEngine {
	calculateWinProbability() {
		const inn = GameState.innings.value;
		const format = GameState.format.value;

		// Win probability for:
		// 1. Chasing in Limited Overs (Innings 2)
		// 2. Chasing in Test Match (Innings 4)
		if (inn !== 2 && !(format === "TEST" && inn === 4)) return;

		const target = GameState.target.value;

		if (!target) {
			GameState.winProbability.value = 50;
			return;
		}

		const current = GameState.score.value;
		const wickets = GameState.wickets.value;
		const ballsThrown = GameState.balls.value;

		const runsNeeded = target - current;
		const ballsLeft = ballsRemaining.value;
		const wicketsInHand = 10 - wickets;

		if (runsNeeded <= 0) {
			GameState.winProbability.value = 100;
			return;
		}
		if (wicketsInHand <= 0 || ballsLeft <= 0) {
			GameState.winProbability.value = 0;
			return;
		}

		const rrr = runsNeeded / (ballsLeft / 6);
		let finalProb = 50;

		if (format === "TEST") {
			// In Tests, 4th-innings chases are driven primarily by wickets in hand and runs remaining
			const wicketFactor = (wicketsInHand / 10) ** 1.15;
			const runDifficulty = clamp(1 - runsNeeded / 450, 0.1, 0.98);
			const pacePenalty =
				rrr > 4.5 ? clamp(1 - (rrr - 4.5) * 0.15, 0.25, 1) : 1;
			finalProb = 100 * wicketFactor * runDifficulty * pacePenalty;
		} else {
			let baseProb = 50;
			// Base Probability based on RRR curve (heuristic)
			// Easy < 6, Par 8, Tough 10, Hard 12+
			if (rrr < 6) baseProb = 99 - 1.5 * rrr;
			else if (rrr < 8) baseProb = 70;
			else if (rrr < 10) baseProb = 50;
			else if (rrr < 12) baseProb = 30;
			else if (rrr < 15) baseProb = 10;
			else baseProb = 1;

			// Fade the wicket penalty as the task drops below ten runs per wicket.
			const pressure = Math.min(1, runsNeeded / (10 * wicketsInHand));
			const resourceFactor = 1 - pressure * (1 - (wicketsInHand / 10) ** 1.2);
			const crr = ballsThrown > 0 ? current / (ballsThrown / 6) : 0;
			const momentum = 1 + pressure * clamp(crr / rrr - 1, -0.2, 0.2);

			finalProb = baseProb * resourceFactor * momentum;
		}

		// Clamp
		finalProb = Math.min(99, Math.max(1, finalProb));

		GameState.winProbability.value = Math.round(finalProb);
	}

	bowlingEngine: BowlingEngine;

	constructor() {
		this.bowlingEngine = new BowlingEngine();
	}

	selectBestBowler() {
		// First, update spell data for the PREVIOUS over (managed implicitly by who was 'current')
		// But wait, this is called BEFORE the new over starts.
		// The last bowler was GameState.bowler.value.
		if (GameState.bowler.value) {
			this.bowlingEngine.updateSpells(GameState.bowler.value);
		}

		const format = GameState.format.value;
		const limit = format === "T20" ? 4 : format === "ODI" ? 10 : 999;
		const current = GameState.bowler.value;
		const squad = GameState.bowlingSquad.value;

		const eligible = squad.filter((p: Player) => {
			if (p.role !== "Bowler" && p.role !== "All-Rounder") return false;
			if ((p.bowlStats?.balls || 0) / 6 >= limit) return false;
			return true;
		});

		const candidates = eligible.length
			? eligible
			: squad.filter((p: Player) => p.name !== current);

		const scored = candidates.map((player) => ({
			player,
			score: this.bowlingEngine.getSelectionScore(player, current),
		}));
		scored.sort((a, b) => b.score - a.score);

		if (scored.length) {
			GameState.bowler.value = scored[0].player.name;
		} else if (squad.length > 0) {
			const fallback = squad.find((p) => p.name !== current) || squad[0];
			GameState.bowler.value = fallback.name;
		}
	}
	updateStats(result: BallOutcome, striker: Player, bowlerName: string) {
		// Runs & Balls
		const legal = isLegal(result);
		const runs = result.extra ? 0 : result.runs;
		const conceded = legal ? runs : result.runs;
		if (result.extra) {
			const extras = GameState.extras.value;
			GameState.extras.value = {
				...extras,
				[result.extra]: extras[result.extra] + result.runs,
			};
		}

		// Global State Update
		if (legal) {
			GameState.balls.value++;
			GameState.freeHit.value = false;
		} else if (result.extra === "Nb" && GameState.format.value !== "TEST")
			GameState.freeHit.value = true;
		GameState.score.value += result.runs;
		GameState.overRuns.value += result.runs;
		GameState.overConceded.value += conceded;
		if (result.isWicket) GameState.wickets.value++;

		// Striker Stats
		if (result.extra !== "Wd") striker.batStats.balls++;
		striker.batStats.runs += runs;
		if (runs === 4) striker.batStats.fours++;
		if (runs === 6) striker.batStats.sixes++;
		if (result.isWicket) striker.batStats.out = true;

		// Bowler Stats
		const bowlerObj = GameState.bowlingSquad.value.find(
			(p) => p.name === bowlerName,
		);
		if (bowlerObj) {
			if (legal) bowlerObj.bowlStats.balls++;
			bowlerObj.bowlStats.runsConceded += conceded;
			if (result.isWicket && result.wicketType !== "runout")
				bowlerObj.bowlStats.wicketsTaken++;
		} else {
			console.error(`Bowler not found: ${bowlerName}`);
			this.selectBestBowler();
		}

		// Timeline Update (Visual Feed)
		// Store simple visual representation for now ('W', '4', '6', '0', '1', etc.)
		const visual = result.isWicket ? "W" : (result.extra ?? result.runs);
		const timelineEntry = {
			id: (GameState.timeline.value[0]?.id ?? 0) + 1,
			value: visual,
		};
		GameState.timeline.value = [
			timelineEntry,
			...GameState.timeline.value,
		].slice(0, 12);

		// Plot completed overs and the final delivery, even a winning wide at the same x.
		const target = GameState.target.value;
		const finished =
			GameState.wickets.value >= 10 ||
			ballsRemaining.value === 0 ||
			(target !== null && GameState.score.value >= target);
		if (finished || (legal && GameState.balls.value % 6 === 0)) {
			GameState.inningsTimeline.value = [
				...GameState.inningsTimeline.value,
				{
					over: GameState.balls.value / 6,
					score: GameState.score.value,
					wickets: GameState.wickets.value,
				},
			];
		}

		this.calculateWinProbability();
	}
}
