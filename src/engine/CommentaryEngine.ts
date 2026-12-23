import {
	type CommentaryTemplates,
	commentaryTemplates,
} from "../data/commentaryTemplates";
import type { Player } from "../types";
import { GameState } from "./GameState";
import type { BallOutcome } from "./SimulationEngine";

export class CommentaryEngine {
	templates: CommentaryTemplates;
	private previousDelivery = "";

	constructor() {
		this.templates = commentaryTemplates;
	}

	getSurname(fullName: string | null | undefined): string {
		if (!fullName) return "The batter";
		const parts = fullName.trim().split(" ");
		return parts.length > 1 ? parts[parts.length - 1] : fullName;
	}

	getCommentary(
		result: BallOutcome,
		bowlerName: string,
		batterName: string,
	): string | undefined {
		const state = GameState;
		const score = state.score.value;
		const balls = state.balls.value;
		const target = state.target.value;
		const format = state.format.value;
		const totalBalls = state.formatConfigs[format].balls;

		let templatePool: string[] = [];
		const bowlerObj = GameState.bowlingSquad.value.find(
			(p) => p.name === bowlerName,
		);
		const style = bowlerObj?.bowlingStyle || "Pace";

		if (result.extra) {
			if (target !== null && score >= target) {
				if (result.extra === "Wd") return "Wide! The extra wins the match.";
				if (result.extra === "Nb") return "No-ball! The extra wins the match.";
			}
			templatePool = [
				{
					Wd: "Wide. One extra and another delivery.",
					Nb:
						format === "TEST"
							? "No-ball. One extra and another delivery."
							: "No-ball! One extra and a free hit to come.",
					B: "Past the keeper for a bye.",
					Lb: "Off the pads for a leg bye.",
				}[result.extra],
			];
		} else if (result.isWicket) {
			templatePool = result.wicketType
				? this.templates.wicket[result.wicketType]
				: style === "Spin"
					? this.templates.wicket.spin
					: this.templates.wicket.default;
			if (!templatePool || templatePool.length === 0)
				templatePool = this.templates.wicket.default;
		} else if (result.runs === 6) {
			if (style === "Spin" && Math.random() > 0.6)
				templatePool = this.templates.six.spin;
			else if (result.shotType === "pull")
				templatePool = this.templates.six.pull;
			else if (result.shotType === "slog")
				templatePool = this.templates.six.slog;
			else if (result.shotType === "drive")
				templatePool = this.templates.six.drive;
			else templatePool = this.templates.six.default;
		} else if (result.runs === 4) {
			if (result.shotType === "drive") templatePool = this.templates.four.drive;
			else if (result.shotType === "pull" || result.shotType === "cut")
				templatePool = this.templates.four.cutPull;
			else if (result.shotType === "edge")
				templatePool = this.templates.four.edge;
			else templatePool = this.templates.four.default;
		} else if (result.runs === 0) {
			if (
				style === "Spin" &&
				(result.deliveryType === "full" || result.deliveryType === "length")
			) {
				if (Math.random() > 0.4) templatePool = this.templates.dot.spin;
				else templatePool = this.templates.dot.default;
			} else if (result.deliveryType === "bouncer")
				templatePool = this.templates.dot.bouncer;
			else if (result.deliveryType === "yorker")
				templatePool = this.templates.dot.yorker;
			else if (result.timing === "missed" || result.timing === "poor")
				templatePool = this.templates.dot.beaten;
			else templatePool = this.templates.dot.default;
		} else {
			templatePool =
				result.runs === 3
					? ["Into the gap! They come back for three."]
					: result.runs === 2
						? ["{batter} finds space and takes two."]
						: this.templates.single;
		}

		const alternatives = templatePool.filter(
			(line) => line !== this.previousDelivery,
		);
		const rawLine = this.getRandom(
			alternatives.length ? alternatives : templatePool,
		);
		this.previousDelivery = rawLine;
		const bName = this.getSurname(batterName);
		const boName = this.getSurname(bowlerName);

		if (!rawLine) return undefined;

		let text = rawLine.replace(/{batter}/g, bName).replace(/{bowler}/g, boName);

		const isCloseFinish =
			format !== "TEST" &&
			target !== null &&
			target - score > 0 &&
			target - score < 20 &&
			totalBalls - balls < 18;
		const currentOver = Math.floor(balls / 6);
		const isDeathStart =
			(format === "T20" && currentOver === 16 && balls % 6 === 1) ||
			(format === "ODI" && currentOver === 40 && balls % 6 === 1);

		if (isCloseFinish && Math.random() > 0.6) {
			text = `${text} ${this.getRandom(this.templates.closeGame)}`;
		} else if (isDeathStart && result.extra !== "Wd" && result.extra !== "Nb") {
			text = `${text} ${this.getRandom(this.templates.deathOvers)}`;
		}

		return text;
	}

	getRandom(arr: string[]): string {
		return arr[Math.floor(Math.random() * arr.length)];
	}

	getMaidenCommentary(bowlerName?: string): string {
		const line = this.getRandom(this.templates.maiden);
		const name = bowlerName ? this.getSurname(bowlerName) : "the bowler";
		return line.replace(/{bowler}/g, name);
	}

	getIntroCommentary(winner: string, decision: string, pitch: string): string {
		this.previousDelivery = "";
		const templates = [
			`Welcome everyone! ${winner} has won the toss and decided to ${decision} first. The pitch looks ${pitch}.`,
			`We are live! ${winner} wins the coin flip. They will ${decision} on this ${pitch} surface.`,
			`Toss news: ${winner} elects to ${decision}. Pitch report suggests it is ${pitch}.`,
		];
		return this.getRandom(templates);
	}

	getMilestoneCommentary(
		milestone: "fifty" | "century",
		batterName: string,
	): string | null {
		const bName = this.getSurname(batterName);
		let lines: string[] = [];
		if (milestone === "fifty") lines = this.templates.fifty;
		if (milestone === "century") lines = this.templates.century;
		if (!lines.length) return null;

		return this.getRandom(lines).replace(/{batter}/g, bName);
	}

	getNewBatterCommentary(batterName: string, player?: Player): string {
		const bName = this.getSurname(batterName);
		let style = "composed";
		if (player) {
			if (player.role === "Bowler") style = "stubborn lower-order";
			else if ((player.aggression ?? 0) >= 92) style = "explosive";
			else if ((player.aggression ?? 0) >= 82) style = "aggressive";
		}
		const line = this.getRandom(this.templates.newBatter);
		return line.replace(/{batter}/g, bName).replace(/{style}/g, style);
	}

	getSituationCommentary(): string {
		return this.getRandom(this.templates.situation);
	}
}
