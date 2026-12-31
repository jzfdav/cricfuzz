import { afterEach, expect, it } from "vitest";
import bangladesh from "../../../public/teams/ban.json";
import england from "../../../public/teams/eng.json";
import { GameEngine } from "../../engine/GameEngine";
import { GameState, resetMatchState } from "../../engine/GameState";
import { ratingModifier, teamModifier } from "../../engine/TeamStrength";
import type { TeamData } from "../../types";

afterEach(() => resetMatchState());
const date = "2026-12-30";
it("uses rating points for the requested format and date", () => {
	expect(teamModifier("T20", "eng", "BAN", 0.4, date)).toBeCloseTo(
		(0.4 * 47) / 491,
	);
	expect(teamModifier("ODI", "ENG", "BAN", 0.4, date)).toBeCloseTo(
		(0.4 * 16) / 174,
	);
	expect(teamModifier("TEST", "ENG", "BAN", 0.2, date)).toBeCloseTo(
		(0.2 * 30) / 174,
	);
	expect(teamModifier("T20", "ENG", "BAN", 0.4, "2026-12-26")).toBe(0);
	expect(teamModifier("TEST", "ENG", "IRE", 0.4, date)).toBe(0);
	expect(teamModifier("TEST", "AFG", "ENG", 0.4, date)).toBe(0);
	expect(teamModifier("ODI", "ENG", "unknown", 0.4, date)).toBe(0);
	expect(teamModifier("T20", "ENG", "BAN", undefined, date)).toBeCloseTo(
		(0.4 * 47) / 491,
	);
	expect(teamModifier("T20", "ENG", "BAN", 0, date)).toBe(0);
	expect(teamModifier("ODI", "ENG", "BAN", undefined, date)).toBeCloseTo(
		(0.2 * 16) / 174,
		10,
	);
	expect(teamModifier("TEST", "ENG", "BAN", undefined, date)).toBeCloseTo(
		(0.2 * 30) / 174,
		10,
	);
});
it("caps both directions and ignores equal or invalid ratings", () => {
	expect(ratingModifier(122, 21, 0.4)).toBe(0.05);
	expect(ratingModifier(21, 122, 0.4)).toBe(-0.05);
	expect(ratingModifier(95, 79, 0.2)).toBe(-ratingModifier(79, 95, 0.2));
	for (const r of [95, 0, -1, NaN, Infinity, null, undefined]) {
		expect(ratingModifier(95, r, 0.4)).toBe(0);
		expect(ratingModifier(r, 95, 0.4)).toBe(0);
	}
});
it("adjusts a rotated XI once on local copies and preserves other attributes", () => {
	const engine = new GameEngine();
	const first = structuredClone(england) as unknown as TeamData;
	const second = structuredClone(bangladesh) as unknown as TeamData;
	first.rosters?.t20.reverse();
	delete first.formWindow;
	delete second.formWindow;
	const original = structuredClone([first, second]);
	GameState.teams.team1Data.value = first;
	GameState.teams.team2Data.value = second;
	for (let i = 0; i < 2; i++) {
		engine.match.selectRoster("T20", 0.4, date);
		for (const [j, side] of [
			GameState.teams.team1,
			GameState.teams.team2,
		].entries()) {
			const roster = original[j].rosters;
			if (!roster || !side.value) throw new Error("Missing XI");
			for (const [idx, p] of roster.t20.entries()) {
				const factor = 1 + ((j === 0 ? 1 : -1) * 0.4 * 47) / 491;
				const current = side.value.players[idx];
				expect(current.battingSkill).toBeCloseTo(p.battingSkill * factor);
				expect(current.bowlingSkill).toBeCloseTo(p.bowlingSkill * factor);
				expect(current.aggression).toBe(p.aggression);
				expect(current.economy).toBe(p.economy);
			}
		}
	}
	expect([first, second]).toEqual(original);
});
