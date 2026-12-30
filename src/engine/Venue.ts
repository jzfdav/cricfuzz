import cities from "../data/venues.json";
import type { TeamData } from "../types";
import type { FormatType, PitchType } from "./GameState";
import { teamModifier } from "./TeamStrength";

export type Venue = keyof typeof cities | "neutral";

export function venueFor(id: string): Venue {
	const key = id.toUpperCase();
	return Object.hasOwn(cities, key) ? (key as Venue) : "neutral";
}

export function venueName(venue: Venue) {
	return venue === "neutral" ? "Neutral venue" : cities[venue];
}

export function skillMultiplier(
	format: FormatType,
	venue: Venue,
	team: Pick<TeamData, "id" | "conditions">,
	opponent: Pick<TeamData, "id">,
	strength?: number,
	asOf = new Date().toISOString().slice(0, 10),
) {
	const profile = team.conditions?.[format];
	const pair = profile?.opponents[opponent.id.toUpperCase()];
	const home = venue !== "neutral" && venue === venueFor(team.id);
	const away = venue !== "neutral" && venue === venueFor(opponent.id);
	if (profile && pair && profile.date <= asOf) {
		const scale = home ? pair.home : away ? pair.away : pair.neutral;
		if (strength === undefined) return scale;
		// Explicit ICC experiments replace only the precomputed ICC component.
		return (
			1 +
			teamModifier(format, team.id, opponent.id, strength, asOf) +
			(scale - pair.neutral)
		);
	}
	// Legacy team files and historical replays may lack dated venue data.
	return 1 + teamModifier(format, team.id, opponent.id, strength, asOf);
}

const pitches = ["Flat", "Green", "Dusty", "Balanced", "Dry"] as const;
export function selectPitch(roll: number, flatThreshold = 0.2): PitchType {
	// The city changes only the Flat/Green boundary. Keep the neutral RNG stream.
	if (roll < 0.4) return roll < flatThreshold ? "Flat" : "Green";
	return pitches[Math.floor(roll * pitches.length)];
}
