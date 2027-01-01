import { expect, test } from "@playwright/test";

test("mixes live and instant fixtures and preserves earlier scorecards", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto("/");
	await page.getByText("Bilateral series").click();
	await page.getByText("Start Series").click();
	await page.getByText("Watch match 1 live").click();
	await page.getByTitle("Pause", { exact: true }).click();
	await page.getByText("Simulate to end").click();
	const first = await page.locator("h1").innerText();
	await page.getByText("Back to series").click();
	await expect(page.getByText(/1 of 3 played/)).toBeVisible();
	await page.getByText("Simulate all remaining").click();
	await expect(page.getByText(/3 of 3 played/)).toBeVisible();
	await expect(page.getByText("Most runs")).toBeVisible();
	await expect(page.getByText("View scorecard")).toHaveCount(3);
	await page.getByText("View scorecard").first().click();
	await expect(page.locator("h1")).toHaveText(first);
	await expect(page.getByText("View Full Scorecard")).toHaveCount(2);
	await page.getByText("Back to series").click();
	await page.getByText("New simulation").click();
	await page.getByText("Start Match").click();
	await expect(page.getByTitle("Pause", { exact: true })).toBeVisible();
});

test("plays a two-Test series one match at a time at the selected venue", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByText("Bilateral series").click();
	await page.getByRole("button", { name: "2", exact: true }).click();
	await page.getByLabel("Venue").selectOption("first");
	await page.locator("#format-select").selectOption("TEST");
	await page.getByText("Start Series").click();
	for (const n of [1, 2]) {
		await page.getByText("Simulate match", { exact: true }).click();
		await expect(page.getByText(`${n} of 2 played`)).toBeVisible();
		await page.getByText("View scorecard").last().click();
		await expect(page.getByText(/India home/)).toBeVisible();
		await page.getByText("Back to series").click();
	}
	await expect(page.getByText("Simulate match")).toHaveCount(0);
	await expect(page.getByText("View scorecard")).toHaveCount(2);
});

test("qualifies two teams and watches the final without changing the table", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await page.goto("/");
	await page.getByRole("button", { name: "Tri-series", exact: true }).click();
	await page.getByLabel("Team 3").selectOption("ind");
	await expect(page.getByLabel("Team 1")).toHaveValue("eng");
	await page.getByLabel("Team 3").selectOption("ban");
	await page.getByLabel("Venue").selectOption("third");
	await page.getByText("Start Tri-series").click();
	const table = page.getByRole("table");
	await expect(table.getByText("Bangladesh")).toBeVisible();
	for (let i = 1; i <= 3; i++) {
		await page.getByText("Simulate match", { exact: true }).click();
		await expect(page.getByText(`${i} of 4 played`)).toBeVisible();
	}
	await expect(table.getByTitle("Qualified")).toHaveCount(2);
	const before = await table.innerText();
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth),
	).toBeLessThanOrEqual(320);
	await page.getByText("Watch final live").click();
	await page.getByText("Simulate to end").click();
	await page.getByText("Back to series").click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		/won the tri-series|Shared title/,
	);
	expect(await table.innerText()).toEqual(before);
	await expect(page.getByText("View scorecard")).toHaveCount(4);
});
test("simulates a double ODI round-robin through the final", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByText("Tri-series", { exact: true }).click();
	await page.getByText("Double round-robin").click();
	await page.locator("#format-select").selectOption("ODI");
	await page.getByText("Start Tri-series").click();
	await page.getByText("Simulate all remaining").click();
	await expect(page.getByText("7 of 7 played")).toBeVisible();
	await expect(page.getByText("View scorecard")).toHaveCount(7);
	await expect(page.getByTitle("Qualified")).toHaveCount(2);
});
test("plays the World Cup league, seeds four qualifiers and watches a semifinal", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await page.goto("/");
	await page.getByText("World Cup", { exact: true }).click();
	await page.getByText("Start World Cup").click();
	await page.getByText("Simulate league").click();
	await expect(page.getByText("45 of 48 played")).toBeVisible({
		timeout: 20000,
	});
	const table = page.getByRole("table");
	await expect(table.getByTitle("Qualified")).toHaveCount(4);
	await expect(table.getByRole("rowheader")).toHaveCount(10);
	const before = await table.innerText();
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth),
	).toBeLessThanOrEqual(320);
	await page.getByLabel("League round").selectOption("1");
	await expect(page.getByText("View scorecard")).toHaveCount(5);
	await page.getByText("View scorecard").first().click();
	await page.getByText("Back to series").click();
	await page.getByText("Watch semifinal 1 live").click();
	await page.getByText("Simulate to end").click();
	await page.getByText("Back to series").click();
	await page.getByText("Simulate semifinal").click();
	await page.getByText("Simulate final").click();
	await expect(page.getByText("48 of 48 played")).toBeVisible();
	await expect(page.locator("h1")).toHaveText(/won the World Cup|Shared title/);
	expect(await table.innerText()).toEqual(before);
	await expect(page.getByText("View scorecard")).toHaveCount(8);
});
test("simulates an ODI World Cup including all knockout games", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByText("World Cup", { exact: true }).click();
	await page.locator("#format-select").selectOption("ODI");
	await page.getByLabel("Venue").selectOption("nz");
	await page.getByText("Start World Cup").click();
	await page.getByText("Simulate all remaining").click();
	await expect(page.getByText("48 of 48 played")).toBeVisible({
		timeout: 20000,
	});
	await expect(page.getByTitle("Qualified")).toHaveCount(4);
	await expect(page.getByText("Most wickets")).toBeVisible();
});
