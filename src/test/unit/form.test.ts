import { readFileSync } from "node:fs";
import { afterEach, expect, it } from "vitest";
import england from "../../../public/teams/eng.json";
import ireland from "../../../public/teams/ire.json";
import { TEAMS } from "../../data/teams";
import { GameEngine } from "../../engine/GameEngine";
import { GameState, resetMatchState } from "../../engine/GameState";
import type { Player, TeamData } from "../../types";

afterEach(() => resetMatchState());

it("applies each active override once and starts without random boosts", () => {
	const engine = new GameEngine();
	const first = structuredClone(england) as unknown as TeamData;
	const second = structuredClone(ireland) as unknown as TeamData;
	GameState.teams.team1Data.value = first;
	GameState.teams.team2Data.value = second;
	for (const fmt of ["t20", "odi", "test"] as const) {
		for (const [date, active] of [
			["2026-12-29", false],
			["2026-12-30", true],
			["2027-03-29", true],
			["2027-03-30", false],
		] as const) {
			engine.match.selectRoster(fmt, 0, date);
			engine.match.startMatch(null, null, () => {});
			for (const [data, side] of [
				[first, GameState.teams.team1],
				[second, GameState.teams.team2],
			] as const) {
				const roster = data.rosters?.[fmt];
				if (!roster || !side.value) throw new Error("Missing XI");
				for (const [i, p] of roster.entries()) {
					const expected = active ? { ...p, ...p.form } : p;
					const current = side.value.players[i];
					for (const k of [
						"aggression",
						"economy",
						"battingSkill",
						"bowlingSkill",
					] as const)
						expect(current[k]).toBe(expected[k]);
				}
			}
		}
	}
	expect(first).toEqual(england);
	expect(second).toEqual(ireland);
});

it("keeps all format adjustments bounded and inactive skills unchanged", () => {
	for (const { id } of TEAMS) {
		const team: TeamData = JSON.parse(
			readFileSync(`public/teams/${id}.json`, "utf8"),
		);
		if (!team.rosters) throw new Error("Missing rosters");
		for (const squad of Object.values(team.rosters)) {
			expect(squad.some((p: Player) => p.form)).toBe(true);
			for (const p of squad) {
				for (const [k, value] of Object.entries<number>(p.form ?? {})) {
					expect(p[k]).toBeGreaterThan(0);
					expect(Math.abs(value / p[k] - 1)).toBeLessThanOrEqual(0.04);
				}
			}
		}
	}
});
