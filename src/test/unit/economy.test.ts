import { describe, expect, it } from "vitest";
import { economyFactor } from "../../engine/Economy";

describe.each([
	{ format: "T20", reference: 7.76 },
	{ format: "ODI", reference: 5.21 },
	{ format: "TEST", reference: 3.19 },
] as const)("$format economy", ({ format, reference }) => {
	const factor = (economy?: number) => economyFactor(format, economy);
	const baseline = factor(reference);

	it("uses the format reference when a bowling record is unavailable", () => {
		for (const rate of [undefined, 0, -1, Number.NaN, Infinity]) {
			expect(factor(rate)).toBe(baseline);
		}
	});

	it("preserves differences between typical bowlers without squaring their effect", () => {
		const low = reference - 0.25;
		const high = reference + 0.25;
		expect(factor(low)).toBeGreaterThan(factor(high));
		// The engine divides boundary weights and multiplies dot weights.
		expect((factor(low) / factor(high)) ** 2).toBeCloseTo(high / low, 10);
	});

	it("bounds the effect of unusually high and low rates", () => {
		expect(factor(0.01)).toBeCloseTo(baseline * 1.25);
		expect(factor(100)).toBeCloseTo(baseline * 0.8);
	});
});
