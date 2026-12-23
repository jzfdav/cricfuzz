import { expect, it } from "vitest";
import { overAxis } from "../../hooks/useWormGraphScales";

it("fits both Test innings and keeps compact labels apart", () => {
	for (const [current, previous] of [
		[60, 60],
		[57, 32],
		[32, 57],
	]) {
		const axis = overAxis(450, current, previous, 250);
		expect(axis.maxOvers).toBe(60);
		expect(axis.ticks).toEqual([0, 10, 20, 30, 40, 50, 60]);
	}
	expect(overAxis(450, 450, 0, 250).ticks.length).toBeLessThanOrEqual(9);
	expect(overAxis(450, 60, 60, 620).ticks).toHaveLength(13);
});

it("keeps limited-overs comparisons at the full innings length", () => {
	for (const overs of [20, 50])
		expect(overAxis(overs, 3, 12, 250).maxOvers).toBe(overs);
});
