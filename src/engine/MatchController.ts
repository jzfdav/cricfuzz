import type {
	CommentaryEntry,
	MatchHistoryEntry,
	Player,
	TeamData,
} from "../types";
import { emptyExtras } from "../types";
import type { CommentaryEngine } from "./CommentaryEngine";
import type { MatchResult, Outcome } from "./Competition";
import { GameplayService } from "./GameplayService";
import {
	ballsRemaining,
	GameState,
	matchConditions,
	resetMatchState,
	resetPlayerStats,
} from "./GameState";
import { MatchSetupService } from "./MatchSetupService";
import type { BallOutcome } from "./SimulationEngine";
import type { StatsEngine } from "./StatsEngine";
export class MatchController {
	result: MatchResult | null = null;
	set instant(value: boolean) {
		this.gameplay.instant = value;
	}
	private setup: MatchSetupService;
	private gameplay: GameplayService;
	private nextCommentaryId = 1;
	private inningsTimer: ReturnType<typeof setTimeout> | null = null;
	private resultTimer: ReturnType<typeof setTimeout> | null = null;

	constructor(
		private stats: StatsEngine,
		private commentary: CommentaryEngine,
	) {
		this.setup = new MatchSetupService(stats, commentary);
		this.gameplay = new GameplayService(
			stats,
			commentary,
			this.addCommentary.bind(this),
			this.endMatch.bind(this),
			this.switchInnings.bind(this),
		);
	}

	/* --- SETUP & TOSS (Delegated) --- */

	setTeams(first: TeamData, second: TeamData) {
		GameState.teams.team1Data.value = first;
		GameState.teams.team2Data.value = second;
		GameState.teams.team1Name.value = first.name;
		GameState.teams.team2Name.value = second.name;
		this.selectRoster(GameState.format.value);
	}

	selectRoster(format: string, strength?: number, asOf?: string) {
		return this.setup.selectRoster(format, strength, asOf);
	}

	performToss(timeRoll?: number) {
		return this.setup.performToss(this.addCommentary.bind(this), timeRoll);
	}

	/* --- MATCH CONTROL --- */

	private clearPendingTimers() {
		if (this.inningsTimer !== null) {
			clearTimeout(this.inningsTimer);
			this.inningsTimer = null;
		}
		if (this.resultTimer !== null) {
			clearTimeout(this.resultTimer);
			this.resultTimer = null;
		}
	}

	stopMatch() {
		this.clearPendingTimers();
		GameState.isRunning.value = false;
	}

	startMatch(_t1: string | null, _t2: string | null, loopCallback: () => void) {
		this.clearPendingTimers();
		GameState.view.value = "live";
		GameState.isRunning.value = true;
		loopCallback();
	}

	resumeMatch(loopCallback: () => void) {
		if (GameState.matchResult.value) return;
		this.clearPendingTimers();
		GameState.isRunning.value = true;
		loopCallback();
	}

	resetToConfig() {
		this.stopMatch();
		resetMatchState();
		this.result = null;
		GameState.view.value = "config";
	}

	resetPlayerStats() {
		GameState.teams.team1.value?.players.forEach(resetPlayerStats);
		GameState.teams.team2.value?.players.forEach(resetPlayerStats);
	}

	rematch(loopCallback: () => void) {
		const venue = GameState.venue.value;
		this.resetToConfig();
		GameState.venue.value = venue;
		this.selectRoster(GameState.format.value);
		this.performToss();
		this.startMatch(null, null, loopCallback);
	}

	switchInnings(loopCallback: () => void) {
		this.stopMatch();

		const entry: MatchHistoryEntry = {
			team: GameState.battingTeamName.value,
			score: GameState.score.value,
			extras: GameState.extras.value,
			wickets: GameState.wickets.value,
			overs: GameState.balls.value,
			batting: structuredClone(GameState.battingSquad.value),
			bowling: structuredClone(GameState.bowlingSquad.value),
			timeline: structuredClone(GameState.inningsTimeline.value),
		};
		GameState.history.value = [...GameState.history.value, entry];

		if (GameState.battingTeamName.value === GameState.teams.team1Name.value) {
			GameState.totalTeam1Score.value += GameState.score.value;
		} else {
			GameState.totalTeam2Score.value += GameState.score.value;
		}

		const isTest = GameState.format.value === "TEST";
		const innings = GameState.innings.value;
		const battingIsTeam1 = entry.team === GameState.teams.team1Name.value;
		const difference =
			GameState.totalTeam1Score.value - GameState.totalTeam2Score.value;
		const lead = battingIsTeam1 ? difference : -difference;
		const followOn = isTest && innings === 2 && lead <= -200;
		if (isTest && innings === 3) {
			if (lead < 0) {
				this.endMatch(
					`${GameState.bowlingTeamName.value} WINS by an innings and ${-lead} runs!`,
					{ winner: GameState.bowlingTeamName.value },
					false,
				);
				return;
			}
			if (ballsRemaining.value === 0) {
				this.endMatch("MATCH DRAWN!", "draw", false);
				return;
			}
			GameState.target.value = lead + 1;
		} else if (!isTest) GameState.target.value = entry.score + 1;
		GameState.innings.value++;
		GameState.score.value = 0;
		GameState.extras.value = emptyExtras();
		GameState.freeHit.value = false;
		GameState.timeline.value = [];
		GameState.wickets.value = 0;
		GameState.balls.value = 0;
		GameState.allOut.value = false;
		GameState.overRuns.value = 0;
		GameState.overConceded.value = 0;
		GameState.lastOverWasMaiden.value = false;
		GameState.nextBatterIndex.value = 2;
		GameState.inningsTimeline.value = [];
		GameState.winProbability.value = 50;

		if (followOn) {
			this.addCommentary(
				`${GameState.bowlingTeamName.value} enforce the follow-on. ${entry.team} bat again.`,
				"intro",
			);
		} else {
			const oldBat = GameState.battingSquad.value;
			const oldBowl = GameState.bowlingSquad.value;
			const oldBatName = GameState.battingTeamName.value;
			const oldBowlName = GameState.bowlingTeamName.value;

			GameState.battingSquad.value = oldBowl;
			GameState.bowlingSquad.value = oldBat;
			GameState.battingTeamName.value = oldBowlName;
			GameState.bowlingTeamName.value = oldBatName;
		}

		GameState.battingSquad.value.forEach(resetPlayerStats);
		GameState.bowlingSquad.value.forEach((p: Player) => {
			p.bowlStats = {
				runsConceded: 0,
				wicketsTaken: 0,
				maidens: 0,
				balls: 0,
			};
		});

		GameState.striker.value = GameState.battingSquad.value[0];
		GameState.nonStriker.value = GameState.battingSquad.value[1];

		this.stats.bowlingEngine.reset();
		GameState.bowler.value = "";
		this.stats.selectBestBowler();

		if (this.gameplay.instant) {
			GameState.isRunning.value = true;
			return;
		}
		this.inningsTimer = setTimeout(() => {
			this.inningsTimer = null;
			if (GameState.view.value !== "live" || GameState.matchResult.value)
				return;
			GameState.isRunning.value = true;
			loopCallback();
		}, 2000);
	}

	endMatch(msg: string, outcome: Outcome, recordHistory = true) {
		this.stopMatch();
		if (recordHistory) {
			const entry: MatchHistoryEntry = {
				team: GameState.battingTeamName.value,
				score: GameState.score.value,
				extras: GameState.extras.value,
				wickets: GameState.wickets.value,
				overs: GameState.balls.value,
				batting: structuredClone(GameState.battingSquad.value),
				bowling: structuredClone(GameState.bowlingSquad.value),
				timeline: structuredClone(GameState.inningsTimeline.value),
			};
			GameState.history.value = [...GameState.history.value, entry];
		}
		const { team1, team2, team1Name, team2Name } = GameState.teams;
		this.result = {
			format: GameState.format.value,
			teams: [
				{
					name: team1Name.value,
					id: team1.value?.id ?? "",
					color: team1.value?.color ?? "",
				},
				{
					name: team2Name.value,
					id: team2.value?.id ?? "",
					color: team2.value?.color ?? "",
				},
			],
			message: msg,
			outcome,
			history: GameState.history.value,
			toss: GameState.tossResult.value,
			conditions: matchConditions.value,
			oversLost: GameState.testOversLost.value,
		};
		GameState.matchResult.value = msg;
		if (this.gameplay.instant) {
			GameState.view.value = "result";
			return;
		}
		this.resultTimer = setTimeout(() => {
			this.resultTimer = null;
			if (GameState.matchResult.value === msg) {
				GameState.view.value = "result";
			}
		}, 3000);
	}

	checkGameStatus(loopCallback: () => void) {
		return this.gameplay.checkGameStatus(loopCallback);
	}

	swapBatters() {
		return this.gameplay.swapBatters();
	}

	processOutcome(res: BallOutcome) {
		return this.gameplay.processOutcome(res);
	}

	resumeCommentary() {
		this.nextCommentaryId = (GameState.commentary.value[0]?.id ?? 0) + 1;
	}

	private addCommentary(
		text: string | null | undefined,
		type: CommentaryEntry["type"],
	) {
		if (!text || this.gameplay.instant) return;
		const b = GameState.balls.value;
		const latest = GameState.timeline.value[0]?.value;
		const illegal = latest === "Wd" || latest === "Nb";
		const ballIndex = illegal ? b : Math.max(b - 1, 0);
		const overStr = `${Math.floor(ballIndex / 6)}.${(ballIndex % 6) + 1}`;

		const entry = {
			id: this.nextCommentaryId++,
			text,
			type,
			over: overStr,
		};
		GameState.commentary.value = [entry, ...GameState.commentary.value].slice(
			0,
			100,
		);
	}
}
