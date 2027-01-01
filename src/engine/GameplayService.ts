import type { CommentaryEntry, Player } from "../types";
import type { CommentaryEngine } from "./CommentaryEngine";
import type { Outcome } from "./Competition";
import { ballsRemaining, GameState } from "./GameState";
import { type BallOutcome, isLegal } from "./SimulationEngine";
import type { StatsEngine } from "./StatsEngine";
export class GameplayService {
	instant = false;
	constructor(
		private stats: StatsEngine,
		private commentary: CommentaryEngine,
		private addCommentary: (
			text: string | null | undefined,
			type: CommentaryEntry["type"],
		) => void,
		private endMatch: (msg: string, outcome: Outcome) => void,
		private switchInnings: (callback: () => void) => void,
	) {}

	swapBatters() {
		const s = GameState.striker.value;
		const ns = GameState.nonStriker.value;
		GameState.striker.value = ns;
		GameState.nonStriker.value = s;
	}

	processOutcome(res: BallOutcome) {
		const striker = GameState.striker.value;
		const oldRuns = striker.batStats.runs;
		striker.batStats.entered = true;
		GameState.nonStriker.value.batStats.entered = true;

		this.stats.updateStats(res, striker, GameState.bowler.value);
		const newRuns = striker.batStats.runs;
		const runsScored = res.runs;

		if (res.isWicket) {
			GameState.lastEvent.value = { type: "wicket", timestamp: Date.now() };
			if (!this.instant && typeof window !== "undefined")
				window.navigator.vibrate?.([40, 30, 40]);
			this.addCommentary(
				this.commentary.getCommentary(
					res,
					GameState.bowler.value,
					striker.name,
				),
				"wicket",
			);

			if (
				GameState.nextBatterIndex.value < GameState.battingSquad.value.length
			) {
				const nextBatter =
					GameState.battingSquad.value[GameState.nextBatterIndex.value];
				if (nextBatter) {
					this.addCommentary(
						this.commentary.getNewBatterCommentary(nextBatter.name, nextBatter),
						"intro",
					);
				}
				if (Math.random() > 0.7) {
					this.addCommentary(this.commentary.getSituationCommentary(), "info");
				}
				const next =
					GameState.battingSquad.value[GameState.nextBatterIndex.value++];
				GameState.striker.value = next;
			} else {
				GameState.allOut.value = true;
			}
		} else {
			if (oldRuns < 50 && newRuns >= 50)
				this.addCommentary(
					this.commentary.getMilestoneCommentary("fifty", striker.name),
					"milestone",
				);
			if (oldRuns < 100 && newRuns >= 100)
				this.addCommentary(
					this.commentary.getMilestoneCommentary("century", striker.name),
					"milestone",
				);

			if (res.runs === 4) {
				GameState.lastEvent.value = { type: "four", timestamp: Date.now() };
				if (!this.instant && typeof window !== "undefined")
					window.navigator.vibrate?.([40]);
				this.addCommentary(
					this.commentary.getCommentary(
						res,
						GameState.bowler.value,
						striker.name,
					),
					"four",
				);
			} else if (res.runs === 6) {
				GameState.lastEvent.value = { type: "six", timestamp: Date.now() };
				if (!this.instant && typeof window !== "undefined")
					window.navigator.vibrate?.([40, 30, 40]);
				this.addCommentary(
					this.commentary.getCommentary(
						res,
						GameState.bowler.value,
						striker.name,
					),
					"six",
				);
			} else if (res.runs === 0) {
				this.addCommentary(
					this.commentary.getCommentary(
						res,
						GameState.bowler.value,
						striker.name,
					),
					"dot",
				);
			} else {
				this.addCommentary(
					this.commentary.getCommentary(
						res,
						GameState.bowler.value,
						striker.name,
					),
					"run",
				);
			}
		}

		if (!isLegal(res)) return;
		const overComplete = GameState.balls.value % 6 === 0;
		if (overComplete) {
			if (GameState.overConceded.value === 0) {
				const bowlerObj = GameState.bowlingSquad.value.find(
					(p: Player) => p.name === GameState.bowler.value,
				);
				if (bowlerObj) bowlerObj.bowlStats.maidens++;
				this.addCommentary(
					this.commentary.getMaidenCommentary(GameState.bowler.value),
					"maiden",
				);
			}
			GameState.overRuns.value = 0;
			GameState.overConceded.value = 0;
		}
		const target = GameState.target.value;
		if (
			this.inningsExhausted() ||
			(target !== null && GameState.score.value >= target)
		)
			return;

		// An odd run on the sixth ball cancels the change of ends.
		const changedEnds = !res.isWicket && runsScored % 2 !== 0;
		if (changedEnds !== overComplete) this.swapBatters();
		if (overComplete) this.stats.selectBestBowler();
	}

	private inningsExhausted() {
		return (
			GameState.allOut.value ||
			GameState.wickets.value >= 10 ||
			ballsRemaining.value === 0
		);
	}

	checkGameStatus(loopCallback: () => void) {
		const format = GameState.format.value;

		const wickets = GameState.wickets.value;
		const score = GameState.score.value;
		const target = GameState.target.value;
		const inn = GameState.innings.value;
		const inningsEnded = this.inningsExhausted();

		if (format === "TEST") {
			if (inn === 4) {
				if (target && score >= target) {
					this.endMatch(
						`${GameState.battingTeamName.value} WINS by ${10 - wickets} wickets!`,
						{ winner: GameState.battingTeamName.value },
					);
					return;
				}
				if (inningsEnded && target !== null) {
					if (!GameState.allOut.value && wickets < 10)
						this.endMatch("MATCH DRAWN!", "draw");
					else if (score === target - 1) this.endMatch("MATCH TIED!", "tie");
					else
						this.endMatch(
							`${GameState.bowlingTeamName.value} WINS by ${target - 1 - score} runs!`,
							{ winner: GameState.bowlingTeamName.value },
						);
				}
			} else if (inningsEnded) {
				if (
					ballsRemaining.value === 0 &&
					(inn !== 3 || (!GameState.allOut.value && wickets < 10))
				) {
					this.endMatch("MATCH DRAWN!", "draw");
					return;
				}
				this.addCommentary(`End of Innings ${inn}.`, "intro");
				this.switchInnings(loopCallback);
			}
			return;
		}
		if (inn === 1) {
			if (inningsEnded) {
				this.addCommentary("End of 1st Innings.", "intro");
				this.switchInnings(loopCallback);
			}
		} else if (inn === 2) {
			if (target && score >= target) {
				this.endMatch(
					`${GameState.battingTeamName.value} WINS by ${10 - wickets} wickets!`,
					{ winner: GameState.battingTeamName.value },
				);
			} else if (inningsEnded) {
				if (target && score === target - 1) this.endMatch("MATCH TIED!", "tie");
				else if (target)
					this.endMatch(
						`${GameState.bowlingTeamName.value} WINS by ${target - 1 - score} runs!`,
						{ winner: GameState.bowlingTeamName.value },
					);
			}
		}
	}
}
