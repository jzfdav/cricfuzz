import {
	type bilateral,
	type Competition,
	type Fixture,
	type MatchResult,
	recordResult,
} from "./Competition";
import { type FormatType, GameState } from "./GameState";
import type { Venue } from "./Venue";

export function triSeries(
	teams: readonly string[],
	format: FormatType,
	venue: Venue,
	rounds: 1 | 2,
) {
	if (teams.length !== 3 || new Set(teams).size !== 3 || format === "TEST")
		throw new Error("Invalid tri-series setup");
	const fixtures: Fixture[] = [];
	for (let round = 0; round < rounds; round++) {
		for (let i = 0; i < teams.length; i++) {
			const a = teams[i],
				b = teams[(i + 1) % teams.length];
			fixtures.push({
				stage: "league",
				number: fixtures.length + 1,
				teams: round ? [b, a] : [a, b],
				format,
				venue,
			});
		}
	}
	return { kind: "tri" as const, teams, fixtures };
}

export function worldCup(
	teams: readonly string[],
	format: FormatType,
	venue: Venue,
) {
	if (
		teams.length < 4 ||
		new Set(teams).size !== teams.length ||
		format === "TEST"
	)
		throw new Error("Invalid World Cup setup");
	// Keep one team fixed and rotate the others. An empty slot represents a bye.
	const slots: (string | null)[] = [...teams];
	if (slots.length % 2) slots.push(null);
	const fixtures: Fixture[] = [];
	for (let round = 1; round < slots.length; round++) {
		for (let i = 0; i < slots.length / 2; i++) {
			const a = slots[i],
				b = slots[slots.length - 1 - i];
			if (a !== null && b !== null)
				fixtures.push({
					number: fixtures.length + 1,
					stage: "league",
					round,
					teams: [a, b],
					format,
					venue,
				});
		}
		slots.splice(1, 0, ...slots.splice(-1));
	}
	return { kind: "cup" as const, teams, fixtures };
}

export type Series =
	| ReturnType<typeof worldCup>
	| ReturnType<typeof bilateral>
	| ReturnType<typeof triSeries>;

export function standings(competition: Competition) {
	const rows = competition.teams.map((team) => ({
		team,
		played: 0,
		wins: 0,
		losses: 0,
		ties: 0,
		points: 0,
		scored: 0,
		faced: 0,
		conceded: 0,
		bowled: 0,
	}));
	for (const { teams, stage, format, result } of competition.fixtures) {
		if (stage !== "league" || !result) continue;
		for (const row of rows) {
			if (!teams.includes(row.team)) continue;
			row.played++;
			if (typeof result.outcome === "string") {
				row.ties++;
				row.points++;
			} else if (result.outcome.winner === row.team) {
				row.wins++;
				row.points += 2;
			} else row.losses++;
			for (const innings of result.history) {
				// History stores legal deliveries in overs. All-out innings use the full allocation.
				const balls =
					innings.wickets === 10
						? GameState.formatConfigs[format].balls
						: innings.overs;
				if (innings.team === row.team) {
					row.scored += innings.score;
					row.faced += balls;
				} else {
					row.conceded += innings.score;
					row.bowled += balls;
				}
			}
		}
	}
	// Use aggregate totals and round only for display. Stable sort preserves setup order for exact ties.
	const rate = (runs: number, balls: number) =>
		balls ? (6 * runs) / balls : 0;
	return rows
		.map((row) => ({
			...row,
			nrr: rate(row.scored, row.faced) - rate(row.conceded, row.bowled),
		}))
		.sort((a, b) => b.points - a.points || b.nrr - a.nrr || b.wins - a.wins);
}

export function recordSeriesResult(
	series: Series,
	fixture: Fixture,
	result: MatchResult,
): Series {
	const updated = recordResult(series, fixture, result);
	if (
		updated.kind === "bilateral" ||
		fixture.stage === "final" ||
		updated.fixtures.some((f) => !f.result)
	)
		return updated;

	const fixtures = [...updated.fixtures];
	function schedule(stage: "semifinal" | "final", a: string, b: string) {
		fixtures.push({
			stage,
			number: fixtures.length + 1,
			teams: [a, b],
			format: fixture.format,
			venue: fixture.venue,
		});
	}
	if (fixture.stage === "semifinal") {
		const winners = fixtures
			.filter((f) => f.stage === "semifinal")
			.map(semifinalWinner);
		schedule("final", winners[0], winners[1]);
	} else {
		const [first, second, third, fourth] = standings(updated);
		if (updated.kind === "cup") {
			schedule("semifinal", first.team, fourth.team);
			schedule("semifinal", second.team, third.team);
		} else schedule("final", first.team, second.team);
	}
	return { ...updated, fixtures };
}

// The higher league seed is always listed first and advances on a tie.
export function semifinalWinner(fixture: Fixture) {
	if (fixture.stage !== "semifinal" || !fixture.result)
		throw new Error("Incomplete semifinal");
	const { outcome } = fixture.result;
	return typeof outcome === "string" ? fixture.teams[0] : outcome.winner;
}
