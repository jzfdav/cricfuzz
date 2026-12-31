import snapshots from "../data/icc-ratings.json";
import { clamp } from "../utils";
import type { FormatType } from "./GameState";

export function ratingModifier(
	a: number | null | undefined,
	b: number | null | undefined,
	strength: number,
) {
	if (
		!a ||
		!b ||
		a <= 0 ||
		b <= 0 ||
		!Number.isFinite(a + b) ||
		!Number.isFinite(strength) ||
		strength <= 0
	)
		return 0;
	return clamp((strength * (a - b)) / (a + b), -0.05, 0.05);
}

// Share the defaults with the venue generator. Explicit zero disables ICC for replays.
export function teamModifier(
	format: FormatType,
	first: string,
	second: string,
	strength = snapshots[format]?.strength,
	asOf = new Date().toISOString().slice(0, 10),
) {
	const snapshot = snapshots[format];
	if (!strength || !snapshot || snapshot.date > asOf) return 0;
	const ratings: Record<string, number | null> = snapshot.ratings;
	return ratingModifier(
		ratings[first.toUpperCase()],
		ratings[second.toUpperCase()],
		strength,
	);
}
