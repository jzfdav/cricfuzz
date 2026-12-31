import { expect, test } from "@playwright/test";

test("starts a match and pauses and resumes the live feed", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Start Match" }).click();
	await page.getByTitle("Pause", { exact: true }).click();
	const balls = page.locator(".ball-pill");
	await expect(balls.first()).toBeVisible();
	const count = await balls.count();
	await page.getByTitle("Play", { exact: true }).click();
	await expect.poll(() => balls.count()).toBeGreaterThan(count);
});
test("failed team fetch keeps setup available for retry", async ({ page }) => {
	await page.route("**/teams/ind.json", (route) =>
		route.fulfill({ status: 503 }),
	);
	await page.goto("/");
	const start = page.getByRole("button", { name: "Start Match" });
	await start.click();
	await expect(page.getByText(/Failed to load teams/)).toBeVisible();
	await page.unroute("**/teams/ind.json");
	await start.click();
	await expect(page.getByTitle("Pause", { exact: true })).toBeVisible();
});

test("loads results on demand, shows both scorecards and starts a rematch", async ({
	page,
}) => {
	let matchRequests = 0;
	let resultRequests = 0;
	page.on("request", (request) => {
		if (
			request.resourceType() === "script" &&
			request.url().includes("/MatchScreen")
		)
			matchRequests++;
		if (
			request.resourceType() === "script" &&
			request.url().includes("/ResultScreen")
		) {
			resultRequests++;
		}
	});
	await page.clock.install();
	await page.goto("/");
	await page.getByRole("button", { name: "Start Match" }).waitFor();
	expect(matchRequests).toBe(0);
	await page.getByRole("button", { name: "Start Match" }).click();
	await page.getByTitle("Pause", { exact: true }).waitFor();
	expect(matchRequests).toBe(1);
	expect(resultRequests).toBe(0);
	await page.getByRole("slider").press("End");
	await page.clock.runFor(30000);
	await expect(page.getByText("Match Finished")).toBeVisible();
	expect(resultRequests).toBe(1);
	await expect(page.getByText(/OVS · Extras/)).toHaveCount(2);
	for (const width of [320, 390, 768]) {
		await page.setViewportSize({ width, height: 844 });
		for (const title of ["Best Batters", "Best Bowlers"]) {
			const rows = page
				.getByRole("heading", { name: title })
				.locator("+ div > div");
			const separated = await rows.evaluateAll(
				(items) =>
					items.length > 0 &&
					items.every((row) => {
						const [name, stats] = row.children;
						return (
							name.getBoundingClientRect().right + 8 <=
								stats.getBoundingClientRect().left &&
							stats.getBoundingClientRect().right <=
								row.getBoundingClientRect().right + 1 &&
							stats.clientHeight <= 20
						);
					}),
			);
			expect(separated).toBe(true);
		}
	}
	await page.getByRole("button", { name: /Rematch/ }).click();
	await expect(page.getByTitle("Pause", { exact: true })).toBeVisible();
	await expect(page.getByText("1st INNINGS", { exact: true })).toBeVisible();
});

test("voice skips grey events, prefers natural English and respects pause and mute", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Math.random = () => 0.1;
		Object.defineProperty(window, "SpeechSynthesisUtterance", {
			value: class {
				constructor(public text: string) {}
			},
		});
		Object.defineProperty(window, "speechSynthesis", {
			value: {
				getVoices() {
					return [
						{ lang: "en-GB", name: "Standard" },
						{ lang: "en-AU", name: "Natural" },
					];
				},
				speak(line: { text: string; lang: string }) {
					document.body.dataset.voice = line.lang;
					document.body.dataset.spoken = line.text;
				},
				cancel() {
					delete document.body.dataset.spoken;
				},
			},
		});
	});
	await page.goto("/");
	await page.getByRole("button", { name: "Start Match" }).click();
	const voice = page.getByRole("button", { name: "Voice commentary" });
	await expect(voice).toHaveAttribute("aria-pressed", "false");
	const body = page.locator("body");
	await expect(body).not.toHaveAttribute("data-spoken");
	await voice.click();
	await expect(page.locator(".ball-pill").first()).toHaveText("0");
	await expect(body).not.toHaveAttribute("data-spoken");
	await page.evaluate(() => {
		Math.random = () => 0.999;
	});
	await expect(body).toHaveAttribute("data-spoken", /.+/);
	await expect(body).toHaveAttribute("data-voice", "en-AU");
	await page.getByTitle("Pause", { exact: true }).click();
	await expect(body).not.toHaveAttribute("data-spoken");
	await page.getByTitle("Play", { exact: true }).click();
	await expect(body).toHaveAttribute("data-spoken", /.+/);
	await voice.click();
	await expect(body).not.toHaveAttribute("data-spoken");
});

test("speaks the tenth wicket once before the innings break", async ({
	page,
}) => {
	await page.clock.install();
	await page.addInitScript(() => {
		Math.random = () => 0.1;
		Object.defineProperty(window, "SpeechSynthesisUtterance", {
			value: class {},
		});
		Object.defineProperty(window, "speechSynthesis", {
			value: {
				getVoices: () => [],
				speak(line: SpeechSynthesisUtterance) {
					const data = document.body.dataset;
					data.calls = String(Number(data.calls ?? 0) + 1);
					line.onend?.call(line, new Event("end") as SpeechSynthesisEvent);
				},
				cancel() {},
			},
		});
	});
	await page.goto("/");
	await page.getByRole("button", { name: "Start Match" }).click();
	await page.getByRole("button", { name: "Voice commentary" }).click();
	await page.getByRole("slider").press("End");
	await page.evaluate(() => {
		Math.random = () => 0.999;
	});
	await page.clock.runFor(3100);
	await expect(page.locator("body")).toHaveAttribute("data-calls", "10");
	await expect(page.getByTitle("Play", { exact: true })).toBeVisible();
});

test("wicket shake stays inside a mobile viewport", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.addInitScript(() => {
		Math.random = () => 0.999;
	});
	await page.clock.install();
	await page.goto("/");
	await page.addStyleTag({
		content: ".animate-shake { animation-play-state: paused !important }",
	});
	await page.getByRole("button", { name: "Start Match" }).click();
	const shake = page.locator(".animate-shake");
	const width = await shake.evaluate((el) => {
		const animation = el.getAnimations()[0];
		animation.pause();
		animation.currentTime =
			Number(animation.effect?.getTiming().duration) * 0.2;
		return document.documentElement.scrollWidth;
	});
	expect(width).toBe(390);
});

test("event effects keep the center clear and respect motion settings", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.addInitScript(() => {
		Math.random = () => 0.999;
	});
	await page.goto("/");
	await page.getByRole("button", { name: "Start Match" }).click();
	const glow = page.locator(".event-glow");
	await expect(glow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
	await expect(glow).toHaveCSS("animation-name", "none");
	await expect(page.locator(".animate-shake")).toHaveCSS(
		"animation-name",
		"none",
	);
	await page.getByRole("slider").press("End");
	await expect(page.locator(".animate-shake")).toHaveCount(0);
	await page.getByTitle("Effects On").click();
	await expect(glow).toHaveCount(0);
});

test("changing the host updates the venue and keeps it through a rematch", async ({
	page,
}) => {
	await page.clock.install();
	await page.goto("/");
	await page.setViewportSize({ width: 390, height: 844 });
	const venue = page.getByLabel("Venue", { exact: true });
	await expect(venue).toHaveValue("neutral");
	await venue.selectOption("second");
	await page.getByLabel("Team 2", { exact: true }).selectOption("ban");
	await expect(venue.locator("option:checked")).toHaveText(
		"Dhaka · Bangladesh home",
	);
	await page.getByRole("button", { name: "Start Match" }).click();
	const host = page.getByText(/Dhaka · Bangladesh home · .* pitch/);
	await expect(host).toBeVisible();
	await page.getByRole("slider").press("End");
	await page.clock.runFor(30000);
	await expect(page.getByText("Match Finished")).toBeVisible();
	await expect(host).toBeVisible();
	await page.getByRole("button", { name: /Rematch/ }).click();
	await expect(page.getByTitle("Pause", { exact: true })).toBeVisible();
	await expect(host).toBeVisible();
});

test("shows the shared Test clock on narrow screens", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 844 });
	await page.goto("/");
	await page.locator("#format-select").selectOption("TEST");
	await page.getByRole("button", { name: "Start Match" }).click();
	await page.getByTitle("Pause", { exact: true }).click();
	const position = page.getByRole("region", { name: "Test match position" });
	await expect(position).toContainText("overs left in match");
	await expect(position).toContainText("batting");
	expect(
		await position.evaluate((el) => el.scrollWidth <= el.clientWidth),
	).toBe(true);
});

test("restores live scores after a hidden tab and keeps the graph collapsed", async ({
	page,
}) => {
	await page.clock.install();
	await page.goto("/");
	await page.getByRole("button", { name: "Start Match" }).click();
	await page.getByTitle("Pause", { exact: true }).click();
	const graph = page.getByRole("img", { name: "Worm Graph" });
	await expect(graph).toBeVisible();
	await page.getByRole("button", { name: "Hide Graph" }).click();
	await expect(graph).toHaveCount(0);
	await page.getByRole("button", { name: "Expand" }).click();
	await expect(graph).toBeVisible();
	await page
		.getByRole("button", { name: "Close match analysis" })
		.last()
		.click();
	await expect(graph).toHaveCount(0);
	const balls = page.locator(".ball-pill");
	const count = await balls.count();
	const setHidden = (hidden: boolean) =>
		page.evaluate((value) => {
			Object.defineProperty(document, "hidden", { configurable: true, value });
			document.dispatchEvent(new Event("visibilitychange"));
		}, hidden);
	await setHidden(true);
	await expect(page.getByRole("main")).toHaveCount(0);
	await expect(balls).toHaveCount(0);
	await page.getByTitle("Play", { exact: true }).click();
	await page.clock.runFor(3000);
	await setHidden(false);
	await expect(page.getByRole("main")).toBeVisible();
	await expect.poll(() => balls.count()).toBeGreaterThan(count);
	await expect(graph).toHaveCount(0);
	await page.getByRole("button", { name: "Show Graph" }).click();
	await expect(graph).toBeVisible();
});
