import { expect, it } from "vitest";
import {
	recordSeriesResult,
	type Series,
	standings,
	triSeries,
	worldCup,
} from "../../engine/Tournament";
import { emptyExtras } from "../../types";

const names = ["India", "Australia", "England"];
function play(series: Series, a: number, b: number, balls = 120, wickets = 5) {
	const fixture = series.fixtures.find((f) => !f.result);
	if (!fixture) throw new Error("No fixture");
	const [first, second] = fixture.teams;
	const team = (name: string) => ({ name, id: name, color: "" });
	return recordSeriesResult(series, fixture, {
		format: fixture.format,
		teams: [team(first), team(second)],
		message: "",
		toss: "",
		conditions: "",
		oversLost: 0,
		outcome: a === b ? "tie" : { winner: a > b ? first : second },
		history: [a, b].map((score, i) => ({
			team: fixture.teams[i],
			score,
			wickets: i ? wickets : 4,
			overs: i ? balls : fixture.format === "ODI" ? 300 : 120,
			extras: emptyExtras(),
			batting: [],
			bowling: [],
			timeline: [],
		})),
	});
}
it("schedules each pair once in each direction", () => {
	const s = triSeries(names, "T20", "neutral", 2);
	expect(s.fixtures.map((f) => f.teams.map((t) => t[0]).join(""))).toEqual([
		"IA",
		"AE",
		"EI",
		"AI",
		"EA",
		"IE",
	]);
	expect(() => triSeries(["A", "A", "C"], "T20", "neutral", 1)).toThrow();
	expect(() => triSeries(names, "TEST", "neutral", 1)).toThrow();
});
it("uses full ODI quota for all-out innings and actual legal balls for chases", () => {
	let s: Series = triSeries(names, "ODI", "neutral", 1);
	s = play(s, 250, 150, 179, 10);
	expect(standings(s)[0]).toMatchObject({ team: "India", points: 2, nrr: 2 });
	s = play(s, 230, 231, 253);
	const australia = standings(s).find((r) => r.team === "Australia");
	expect(australia?.nrr).toBeCloseTo(380 / 100 - (481 * 6) / 553, 10);
	expect(australia).toMatchObject({ losses: 2, points: 0 });
});
it("breaks a three-way points tie by NRR and freezes league standings during the final", () => {
	let s: Series = triSeries(names, "T20", "IND", 1);
	s = play(s, 160, 150);
	s = play(s, 180, 130);
	expect(s.fixtures).toHaveLength(3);
	s = play(s, 190, 145);
	const table = standings(s);
	expect(table.map((r) => r.points)).toEqual([2, 2, 2]);
	expect(s.fixtures[3]).toMatchObject({
		stage: "final",
		teams: ["Australia", "England"],
		venue: "IND",
	});
	s = play(s, 130, 131, 95);
	expect(s.fixtures).toHaveLength(4);
	expect(standings(s)).toEqual(table);
});
it("splits tied matches and uses selection order for identical records", () => {
	let s: Series = triSeries(names, "T20", "neutral", 2);
	for (let n = 0; n < 6; n++) s = play(s, 168, 168);
	expect(standings(s)[0]).toMatchObject({
		points: 4,
		ties: 4,
		nrr: 0,
		played: 4,
	});
	expect(s.fixtures[6].teams).toEqual(names.slice(0, 2));
	expect(play(s, 100, 100).fixtures).toHaveLength(7);
});
const field = Array.from({ length: 10 }, (_, i) => `Team ${i + 1}`);
it("plays 45 unique league games in nine full rounds", () => {
	const cup = worldCup(field, "ODI", "neutral");
	expect(cup.fixtures).toHaveLength(45);
	const pairs = cup.fixtures.map((f) => [...f.teams].sort().join("/"));
	expect(new Set(pairs).size).toBe(45);
	for (let i = 1; i <= 9; i++) {
		const participants = cup.fixtures
			.filter((f) => f.round === i)
			.flatMap((f) => f.teams);
		expect(participants.sort()).toEqual([...field].sort());
	}
	expect(() => worldCup(field, "TEST", "neutral")).toThrow();
	expect(() => worldCup(names, "ODI", "neutral")).toThrow();
});
it("seeds the top four, advances a lower-seeded winner and resolves a tied semifinal", () => {
	let cup: Series = worldCup(field, "T20", "AUS");
	for (let i = 0; i < 44; i++) cup = play(cup, 150 + i, 130);
	expect(cup.fixtures).toHaveLength(45);
	cup = play(cup, 125, 126);
	const table = standings(cup);
	expect(table.every((row) => row.played === 9)).toBe(true);
	const [a, b, c, d] = table.map((row) => row.team);
	expect(cup.fixtures.slice(45).map((f) => f.teams)).toEqual([
		[a, d],
		[b, c],
	]);
	cup = play(cup, 110, 111, 90);
	expect(cup.fixtures).toHaveLength(47);
	cup = play(cup, 130, 130);
	expect(cup.fixtures[47]).toMatchObject({
		stage: "final",
		number: 48,
		teams: [d, b],
		venue: "AUS",
	});
	cup = play(cup, 150, 149);
	expect(cup.fixtures).toHaveLength(48);
	expect(cup.fixtures[47].result?.outcome).toEqual({ winner: d });
	expect(standings(cup)).toEqual(table);
});
