import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import afghanistan from "../../../public/teams/afg.json";
import australia from "../../../public/teams/aus.json";
import bangladesh from "../../../public/teams/ban.json";
import england from "../../../public/teams/eng.json";
import india from "../../../public/teams/ind.json";
import { TEAMS } from "../../data/teams";
import { GameEngine } from "../../engine/GameEngine";
import { GameState, resetMatchState } from "../../engine/GameState";
import { teamModifier } from "../../engine/TeamStrength";
import { selectPitch, skillMultiplier, venueFor } from "../../engine/Venue";
import type { TeamData } from "../../types";

afterEach(() => {
	vi.useRealTimers();
	resetMatchState();
});

it("preserves neutral pitch intervals and falls back for missing samples", () => {
	for (const [i, p] of [
		"Flat",
		"Green",
		"Dusty",
		"Balanced",
		"Dry",
	].entries()) {
		expect(selectPitch(i / 5)).toBe(p);
		expect(selectPitch(i / 5, afghanistan.conditions.TEST.flatThreshold)).toBe(
			p,
		);
	}
	expect(venueFor("unknown")).toBe("neutral");
	expect(selectPitch(0.22, india.conditions.T20.flatThreshold)).toBe("Flat");
	expect(selectPitch(0.14, bangladesh.conditions.T20.flatThreshold)).toBe(
		"Green",
	);
	expect(selectPitch(0.14, bangladesh.conditions.TEST.flatThreshold)).toBe(
		"Flat",
	);
});

const teams: TeamData[] = TEAMS.map((t) =>
	JSON.parse(readFileSync(`public/teams/${t.id}.json`, "utf8")),
);
it.each(["T20", "ODI", "TEST"] as const)(
	"checks all precomputed %s pairs and neutral ICC parity",
	(format) => {
		const prior = { T20: 0.015, ODI: 0.02, TEST: 0.03 }[format];
		for (const host of teams) {
			const profile = host.conditions?.[format];
			if (!profile) throw new Error("Missing conditions");
			expect(Object.keys(profile.opponents)).toHaveLength(9);
			expect(profile.flatThreshold).toBeGreaterThanOrEqual(0.1);
			expect(profile.flatThreshold).toBeLessThanOrEqual(0.301);
			for (const visitor of teams) {
				if (host === visitor) continue;
				const a = profile.opponents[visitor.id];
				const b = visitor.conditions?.[format].opponents[host.id];
				if (!b) throw new Error("Missing reverse pairing");
				expect(a.neutral).toBe(
					1 +
						teamModifier(format, host.id, visitor.id, undefined, "2026-12-30"),
				);
				for (const venue of [
					venueFor(host.id),
					venueFor(visitor.id),
					"neutral",
				] as const) {
					const enabled = skillMultiplier(
						format,
						venue,
						host,
						visitor,
						undefined,
						"2026-12-30",
					);
					const disabled = skillMultiplier(
						format,
						venue,
						host,
						visitor,
						0,
						"2026-12-30",
					);
					expect(enabled - disabled).toBeCloseTo(a.neutral - 1, 10);
				}
				expect(a.home + b.away).toBeCloseTo(2 + prior, 10);
				expect(Math.abs(b.away - b.neutral)).toBeLessThanOrEqual(
					prior / 2 + 1e-10,
				);
			}
		}
	},
);
it("distinguishes visitors in Bangladesh and skips future data", () => {
	const b = bangladesh.conditions.T20.opponents;
	expect(b.ENG.home - b.ENG.neutral).toBeGreaterThan(
		b.IND.home - b.IND.neutral,
	);
	expect(
		skillMultiplier("T20", "BAN", england, bangladesh, undefined, "2026-12-30"),
	).toBe(england.conditions.T20.opponents.BAN.away);
	expect(
		skillMultiplier("T20", "BAN", england, bangladesh, undefined, "2022-01-01"),
	).toBe(1);
});
it("applies home skills once, independently of selection order and without changing rosters", () => {
	vi.useFakeTimers().setSystemTime(new Date("2026-12-30"));
	const engine = new GameEngine();
	GameState.format.value = "ODI";
	const a = structuredClone(india) as unknown as TeamData;
	const b = structuredClone(australia) as unknown as TeamData;
	GameState.venue.value = "AUS";
	for (const swapped of [true, false]) {
		GameState.teams.team1Data.value = swapped ? b : a;
		GameState.teams.team2Data.value = swapped ? a : b;
		engine.match.selectRoster("ODI", undefined, "2026-12-30");
		const home = (swapped ? GameState.teams.team1 : GameState.teams.team2).value
			?.players[0];
		const visitor = (swapped ? GameState.teams.team2 : GameState.teams.team1)
			.value?.players[0];
		expect(home?.battingSkill).toBeCloseTo(
			(australia.rosters.odi[0].form?.battingSkill ??
				australia.rosters.odi[0].battingSkill) *
				australia.conditions.ODI.opponents.IND.home,
		);
		expect(visitor?.battingSkill).toBeCloseTo(
			(india.rosters.odi[0].form?.battingSkill ??
				india.rosters.odi[0].battingSkill) *
				india.conditions.ODI.opponents.AUS.away,
		);
	}
	engine.match.rematch(() => {});
	expect(GameState.venue.value).toBe("AUS");
	expect(GameState.teams.team2.value?.players[10].bowlingSkill).toBeCloseTo(
		(australia.rosters.odi[10].form?.bowlingSkill ??
			australia.rosters.odi[10].bowlingSkill) *
			australia.conditions.ODI.opponents.IND.home,
	);
	expect(a).toEqual(india);
	expect(b).toEqual(australia);
	engine.match.resetToConfig();
	expect(GameState.venue.value).toBe("neutral");
});
