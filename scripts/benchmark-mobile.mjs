import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { preview } from "vite";

const runs = 5;
const builds = process.argv.slice(2);
const offline = builds[0] === "--offline";
if (offline) builds.shift();
if (!builds.length) builds.push("dist");

async function measure(browser, url) {
	const page = await browser.newPage({
		viewport: { width: 390, height: 844 },
		deviceScaleFactor: 2,
		isMobile: true,
		hasTouch: true,
		serviceWorkers: offline ? "allow" : "block",
	});
	try {
		const cdp = await page.context().newCDPSession(page);
		await cdp.send("Network.enable");
		// Keep the comparison local even for older builds with external fonts.
		await cdp.send("Network.setBlockedURLs", { urls: ["https://*"] });
		await cdp.send("Network.emulateNetworkConditions", {
			offline: false,
			latency: 80,
			downloadThroughput: 200000,
			uploadThroughput: 100000,
		});
		await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
		await cdp.send("Performance.enable");
		const taskTime = async () => {
			const { metrics } = await cdp.send("Performance.getMetrics");
			return (
				metrics.find((metric) => metric.name === "TaskDuration").value * 1000
			);
		};

		await page.goto(url);
		if (offline) {
			// Prime only the default pair, then require a new navigation and a full match offline.
			await page.waitForFunction(() => !!navigator.serviceWorker.controller);
			await page.getByRole("button", { name: "Start Match" }).tap();
			await page.getByTitle("Pause", { exact: true }).waitFor();
			await page.waitForFunction(async () => {
				const urls = (await (await caches.open("cricfuzz-rosters")).keys()).map(
					(request) => new URL(request.url).pathname,
				);
				return (
					urls.length === 2 &&
					urls.includes("/teams/ind.json") &&
					urls.includes("/teams/aus.json")
				);
			});
			await page.context().setOffline(true);
			await page.reload();
		}
		await page.waitForFunction(
			() => performance.getEntriesByName("first-contentful-paint").length > 0,
		);
		const startup = await page.evaluate(() => ({
			paintMs: performance.getEntriesByName("first-contentful-paint")[0]
				.startTime,
			initialJsBytes: performance
				.getEntriesByType("resource")
				.filter((entry) => entry.name.endsWith(".js"))
				.reduce((total, entry) => total + entry.encodedBodySize, 0),
		}));

		// Keep the native clock for network timing. Only fast-forward play after kickoff.
		await page.evaluate(() => {
			const now = performance.now.bind(performance);
			let start;
			document.addEventListener(
				"click",
				() => {
					start = now();
				},
				{ once: true, capture: true },
			);
			const observer = new MutationObserver(() => {
				if (document.querySelector('[title="Pause"]')) {
					window.matchStartMs = now() - start;
					observer.disconnect();
				}
			});
			observer.observe(document.body, { childList: true, subtree: true });
		});
		await page.clock.install();
		await page.locator("#speed-range").press("End");
		await page.evaluate(() => {
			let seed = 427;
			Math.random = () => {
				seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
				return seed / 2 ** 32;
			};
		});
		await page.getByRole("button", { name: "Start Match" }).tap();
		await page.getByTitle("Pause", { exact: true }).waitFor();
		const startMs = await page.evaluate(() => window.matchStartMs);
		assert.ok(Number.isFinite(startMs) && startMs > 0);
		const before = await taskTime();
		await page.clock.runFor(30000);
		await page.getByText("Match Finished").waitFor();
		const matchTaskMs = (await taskTime()) - before;
		assert.equal(await page.getByText(/OVS · Extras/).count(), 2);
		const result = await page.locator("h1").innerText();
		return { ...startup, startMs, matchTaskMs, result };
	} finally {
		await page.close();
	}
}

const browser = await chromium.launch();
const servers = [];
try {
	for (const dir of builds) {
		const server = await preview({
			configFile: false,
			build: { outDir: resolve(dir) },
			preview: { host: "127.0.0.1", port: 0, open: false },
		});
		servers.push({ dir, server, samples: [] });
	}
	let expected;
	// Warm up once, then alternate the order to limit timing bias.
	for (let round = 0; round <= runs; round++) {
		for (const build of round % 2 ? [...servers].reverse() : servers) {
			const { result, ...sample } = await measure(
				browser,
				build.server.resolvedUrls.local[0],
			);
			expected ??= result;
			assert.equal(result, expected, "Seeded match result changed");
			if (round) build.samples.push(sample);
		}
	}
	console.log(`Median of ${runs} runs per build. ${expected}`);
	console.table(
		servers.map(({ dir, samples }) => {
			const row = { dir };
			for (const key of Object.keys(samples[0])) {
				const sorted = samples.map((s) => s[key]).sort((a, b) => a - b);
				row[key] = Math.round(sorted[Math.floor(runs / 2)]);
			}
			return row;
		}),
	);
} finally {
	await browser.close();
	await Promise.all(servers.map(({ server }) => server.close()));
}
