import profile from "../data/test-time.json";
import type { Venue } from "./Venue";

// Sample the playable time once. A reduced schedule can still yield a result.
export function testOvers(venue: Venue, roll: number) {
	const rate = profile.rates[venue] ?? profile.rates.neutral;
	if (roll >= rate) return 450;
	return profile.reducedOvers[
		Math.floor((roll / rate) * profile.reducedOvers.length)
	];
}
