import { readFileSync } from "node:fs";
import { assert, expect, it } from "vitest";
import { TEAMS } from "../../data/teams";
import type { TeamData } from "../../types";

it.each(TEAMS)("$name has playable XIs in every format", ({ id, name }) => {
	const team: TeamData = JSON.parse(
		readFileSync(`public/teams/${id}.json`, "utf8"),
	);
	expect(team.id.toLowerCase()).toBe(id);
	expect(team.name).toBe(name);
	assert.isDefined(team.rosters);
	for (const format of ["t20", "odi", "test"] as const) {
		const xi = team.rosters[format];
		expect(xi, format).toHaveLength(11);
		expect(new Set(xi.map((p) => p.name.trim().toLowerCase())).size).toBe(11);
		expect(xi.filter((p) => p.role === "WicketKeeper")).toHaveLength(1);
		const bowlers = xi.filter(
			(p) => p.role === "Bowler" || p.role === "All-Rounder",
		);
		expect(bowlers.length, format).toBeGreaterThanOrEqual(5);
		for (const player of xi) {
			expect(player.name.trim()).not.toBe("");
			expect(["Batter", "WicketKeeper", "All-Rounder", "Bowler"]).toContain(
				player.role,
			);
			expect(player.battingSkill).toBeGreaterThan(0);
			expect(player.aggression).toBeGreaterThan(0);
		}
		for (const player of bowlers) {
			expect(["Pace", "Spin"]).toContain(player.bowlingStyle);
			expect(player.bowlingSkill).toBeGreaterThan(0);
			expect(player.economy).toBeGreaterThan(0);
		}
	}
});
