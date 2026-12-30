import { clamp } from "../utils";
import type { FormatType } from "./GameState";

// Reference = six times runs conceded / legal balls in the international
// career snapshot. The anchor accounts for each format's base scoring weights.
const calibration = {
	T20: { reference: 7.76, anchor: 1 },
	ODI: { reference: 5.21, anchor: 1.37 },
	TEST: { reference: 3.19, anchor: 1.53 },
};

export function economyFactor(format: FormatType, economy?: number) {
	const { reference, anchor } = calibration[format];
	if (!economy || economy <= 0 || !Number.isFinite(economy)) return anchor;
	// Dots multiply by this factor and boundaries divide by it. A square
	// root makes their relative odds linear in economy inside the bounds.
	return anchor * Math.sqrt(clamp(reference / economy, 0.64, 1.5625));
}
