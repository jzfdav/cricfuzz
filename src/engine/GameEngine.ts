import { batch } from "@preact/signals";
import type { TeamData } from "../types";
import { CommentaryEngine } from "./CommentaryEngine";
import type { Fixture } from "./Competition";
import { GameState } from "./GameState";
import { MatchController } from "./MatchController";
import { SimulationEngine } from "./SimulationEngine";
import { StatsEngine } from "./StatsEngine";

export class GameEngine {
	commentary: CommentaryEngine;
	simulation: SimulationEngine;
	stats: StatsEngine;
	match: MatchController;

	timer: ReturnType<typeof setTimeout> | null;
	pauseMultiplier: number;

	constructor() {
		this.commentary = new CommentaryEngine();
		this.simulation = new SimulationEngine();
		this.stats = new StatsEngine();
		this.match = new MatchController(this.stats, this.commentary);

		this.timer = null;
		this.pauseMultiplier = 1;
	}

	private clearTimer() {
		if (this.timer !== null) {
			clearTimeout(this.timer);
			this.timer = null;
		}
	}

	prepareFixture(fixture: Fixture, participants: readonly TeamData[]) {
		const [first, second] = fixture.teams.map((name) =>
			participants.find((t) => t.name === name),
		);
		if (!first || !second || fixture.result) throw new Error("Invalid fixture");
		this.resetToConfig();
		GameState.format.value = fixture.format;
		GameState.venue.value = fixture.venue;
		this.match.setTeams(first, second);
		this.performToss();
	}

	// Facade Methods (UI calls these)
	performToss() {
		this.match.performToss();
	}

	startMatch(t1: string | null, t2: string | null) {
		this.clearTimer();
		this.match.startMatch(t1, t2, () => this.loop());
	}

	rematch() {
		this.clearTimer();
		this.match.rematch(() => this.loop());
	}

	resetToConfig() {
		this.clearTimer();
		this.match.resetToConfig();
	}

	stopMatch() {
		this.clearTimer();
		this.match.stopMatch();
	}

	resumeMatch() {
		this.clearTimer();
		this.match.resumeMatch(() => this.loop());
	}

	setSpeed(val: number) {
		GameState.speed.value = val;
	}

	getDelay() {
		const val = GameState.speed.value;
		const delay = 2020 - val * 19.7;
		return Math.max(50, delay);
	}

	loop() {
		this.clearTimer();
		if (!GameState.isRunning.value) return;

		// Publish score, commentary and innings changes together for each delivery.
		batch(() => this.playBall());

		if (!GameState.isRunning.value || GameState.matchResult.value) return;

		const delay = this.getDelay() * (this.pauseMultiplier || 1);
		this.pauseMultiplier = 1; // Reset for next ball
		this.timer = setTimeout(() => this.loop(), delay);
	}

	// Continue from the toss, a pause or an innings break using the live delivery path.
	finishMatch() {
		this.stopMatch();
		this.match.instant = true;
		try {
			return batch(() => {
				GameState.isRunning.value = true;
				for (
					let i = 0;
					i < 5000 && !this.match.result && GameState.isRunning.value;
					i++
				)
					this.playBall();
				if (!this.match.result) throw new Error("Match could not finish");
				return this.match.result;
			});
		} finally {
			this.stopMatch();
			this.match.instant = false;
			this.pauseMultiplier = 1;
		}
	}

	playBall() {
		const batter = GameState.striker.value;
		const bowlerObj = GameState.bowlingSquad.value.find(
			(p) => p.name === GameState.bowler.value,
		);

		if (!batter || !bowlerObj) {
			console.error("Missing batter or bowler");
			this.match.stopMatch();
			return;
		}

		// 1. Simulate
		const result = this.simulation.simulateBall(batter, bowlerObj);

		// 2. Process Result (Update Stats, Commentary)
		if (result.isWicket) {
			// Side-effect: Pause is handled by pauseMultiplier which lives here.
			this.pauseMultiplier = 4;
		}

		this.match.processOutcome(result);

		// 3. Check Rules (Win/Loss/Transition)
		this.match.checkGameStatus(() => this.loop());
	}
}
