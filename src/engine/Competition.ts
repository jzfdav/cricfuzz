import type { MatchHistoryEntry, TeamData } from "../types";
import type { FormatType } from "./GameState";
import type { Venue } from "./Venue";

type TeamSummary = Pick<TeamData, "id" | "name" | "color">;
export type Outcome = { winner: string } | "tie" | "draw";
export interface MatchResult {
	format: FormatType;
	teams: readonly [TeamSummary, TeamSummary];
	outcome: Outcome;
	message: string;
	history: MatchHistoryEntry[];
	toss: string;
	conditions: string;
	oversLost: number;
}

// Team names match the identifiers used in innings history.
export interface Fixture {
	stage?: "league" | "semifinal" | "final";
	round?: number;
	number: number;
	teams: readonly [string, string];
	format: FormatType;
	venue: Venue;
	result?: MatchResult;
}

export interface Competition {
	teams: readonly string[];
	fixtures: readonly Fixture[];
}

export const seriesLengths = [2, 3, 5, 7];
export function bilateral(
	teams: readonly [string, string],
	format: FormatType,
	venue: Venue,
	length: number,
) {
	if (teams[0] === teams[1] || !seriesLengths.includes(length))
		throw new Error("Invalid series setup");
	return {
		kind: "bilateral" as const,
		teams,
		fixtures: Array.from(
			{ length },
			(_, i): Fixture => ({ number: i + 1, teams, format, venue }),
		),
	};
}

export function recordResult<T extends Competition>(
	competition: T,
	fixture: Fixture,
	result: MatchResult,
): T {
	if (!competition.fixtures.includes(fixture) || fixture.result)
		throw new Error("Unknown or completed fixture");
	if (
		result.format !== fixture.format ||
		fixture.teams.some((name, i) => name !== result.teams[i].name)
	)
		throw new Error("Result does not match fixture");
	if (
		typeof result.outcome === "object" &&
		!fixture.teams.includes(result.outcome.winner)
	)
		throw new Error("Invalid winner");
	return {
		...competition,
		fixtures: competition.fixtures.map((f) =>
			f === fixture ? { ...f, result } : f,
		),
	};
}

export function seriesSummary(series: ReturnType<typeof bilateral>) {
	const [first, second] = series.teams;
	let a = 0,
		b = 0,
		ties = 0,
		draws = 0,
		remaining = 0;
	for (const { result } of series.fixtures) {
		if (!result) remaining++;
		else if (result.outcome === "tie") ties++;
		else if (result.outcome === "draw") draws++;
		else if (result.outcome.winner === first) a++;
		else b++;
	}
	const leader = a > b ? first : second;
	let status = "Ready to play";
	if (!remaining)
		status = a === b ? "Series drawn" : `${leader} won the series`;
	else if (Math.abs(a - b) > remaining)
		status = `${leader} clinched the series`;
	else if (a !== b) status = `${leader} lead`;
	else if (remaining < series.fixtures.length) status = "Series level";
	return { a, b, ties, draws, remaining, status };
}

export function leaders(competition: Competition) {
	const runs = new Map<string, number>(),
		wickets = new Map<string, number>();
	for (const { result, teams } of competition.fixtures) {
		for (const inn of result?.history ?? []) {
			const opponent = teams[0] === inn.team ? teams[1] : teams[0];
			for (const p of inn.batting) {
				const key = `${p.name} · ${inn.team}`;
				runs.set(key, (runs.get(key) ?? 0) + p.batStats.runs);
			}
			for (const p of inn.bowling) {
				const key = `${p.name} · ${opponent}`;
				wickets.set(key, (wickets.get(key) ?? 0) + p.bowlStats.wicketsTaken);
			}
		}
	}
	const top = (values: Map<string, number>) =>
		[...values]
			.filter(([, v]) => v > 0)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 3);
	return { runs: top(runs), wickets: top(wickets) };
}
