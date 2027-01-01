import { chromium, expect, test } from "@playwright/test";

test("restores a paused live series from disk after Chromium restarts", async ({
	baseURL,
}, info) => {
	const launch = () =>
		chromium.launchPersistentContext(info.outputPath("profile"), { baseURL });
	let browser = await launch();
	try {
		const page = browser.pages()[0];
		await page.goto("/");
		await page.getByText("Bilateral series", { exact: true }).click();
		await page.getByText("Start Series").click();
		await page.getByText("Watch match 1 live").click();
		await page.getByTitle("Pause", { exact: true }).click();
		const balls = await page.locator(".ball-pill").allTextContents();
		expect(balls.length).toBeGreaterThan(0);
		await page.getByText("Save & exit").click();
		await expect(page.getByText(/In progress/)).toBeVisible();
		await browser.close();
		browser = await launch();
		const restored = browser.pages()[0];
		await restored.goto("/");
		await restored.getByRole("button", { name: /Resume .*Bilateral/ }).click();
		await expect(restored.getByTitle("Play", { exact: true })).toBeVisible();
		await expect(restored.locator(".ball-pill")).toHaveText(balls);
		await restored.getByTitle("Play", { exact: true }).click();
		await expect
			.poll(() => restored.locator(".ball-pill").count())
			.toBeGreaterThan(balls.length);
		await restored.getByTitle("Pause", { exact: true }).click();
		await restored.reload();
		await restored.getByRole("button", { name: /Resume .*Bilateral/ }).click();
		await expect(restored.getByTitle("Play", { exact: true })).toBeVisible();
		expect(await restored.locator(".ball-pill").count()).toBeGreaterThan(
			balls.length,
		);
		await restored.getByText("Simulate to end").click();
		await expect(restored.getByText("Back to series")).toBeVisible();
		await restored.reload();
		await restored.getByRole("button", { name: /Resume .*Bilateral/ }).click();
		await expect(restored.getByText(/1 of 3 played/)).toBeVisible();
		await expect(restored.getByText("View scorecard")).toHaveCount(1);
	} finally {
		await browser.close();
	}
});

test("retains separate competitions, qualifiers and completed scorecards", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByText("Tri-series", { exact: true }).click();
	await page.getByText("Start Tri-series").click();
	for (let n = 1; n <= 3; n++) {
		await page.getByText("Simulate match", { exact: true }).click();
		await expect(page.getByText(`${n} of 4 played`)).toBeVisible();
	}
	const standings = await page.getByRole("table").innerText();
	await page.getByText("Save & exit").click();
	await page.getByText("World Cup", { exact: true }).click();
	await page.getByText("Start World Cup").click();
	await page.getByText("Simulate league").click();
	await expect(page.getByText("45 of 48 played")).toBeVisible({
		timeout: 20000,
	});
	await expect(page.getByText("Saved on this browser")).toBeVisible();
	const table = await page.getByRole("table").innerText();
	await page.reload();
	await page.getByRole("button", { name: /Resume .*World Cup/ }).click();
	await expect(page.getByText("Watch semifinal 1 live")).toBeVisible();
	expect(await page.getByRole("table").innerText()).toEqual(table);
	await page.getByText("Save & exit").click();
	await page.getByRole("button", { name: /Resume .*Tri-series/ }).click();
	expect(await page.getByRole("table").innerText()).toEqual(standings);
	await page.getByText("Simulate final").click();
	await page.getByText("New simulation").click();
	await page.getByRole("button", { name: /Review .*Tri-series/ }).click();
	await expect(page.getByText("View scorecard")).toHaveCount(4);
	await page.getByText("New simulation").click();
	page.once("dialog", (dialog) => dialog.accept());
	await page.getByRole("button", { name: /Delete .*Tri-series/ }).click();
	await expect(
		page.getByRole("button", { name: /Review .*Tri-series/ }),
	).toHaveCount(0);
	await page.reload();
	await expect(
		page.getByRole("button", { name: /Resume .*World Cup/ }),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: /Review .*Tri-series/ }),
	).toHaveCount(0);
});
test("warns about unavailable storage without blocking simulation", async ({
	page,
}) => {
	await page.addInitScript(() =>
		Object.defineProperty(window, "indexedDB", {
			get() {
				throw new Error("Storage disabled");
			},
		}),
	);
	await page.goto("/");
	await expect(page.getByText(/Browser storage unavailable/)).toBeVisible();
	await page.getByText("Bilateral series", { exact: true }).click();
	await page.getByText("Start Series").click();
	await expect(page.getByText(/Autosave failed/)).toBeVisible();
	await page.getByText("Simulate match", { exact: true }).click();
	await expect(page.getByText(/1 of 3 played/)).toBeVisible();
	page.once("dialog", (dialog) => dialog.dismiss());
	await page.getByText("Save & exit").click();
	await expect(page.getByText("Watch match 2 live")).toBeEnabled();
});
