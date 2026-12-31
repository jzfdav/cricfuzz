// Run from the repository root with a match count and one of:
// a baseline revision or team directory, --economy, or --league [firstSeed] [strength].

import { execFile } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { promisify } from "node:util";
import { createServer } from "vite";

const count = Number(process.argv[2] ?? 1000);
const revision = process.argv[3] ?? "58a5946";
if (!Number.isSafeInteger(count) || count < 1)
	throw new Error("Expected a positive match count");

// --economy compares the current XIs at different economy inputs after roster selection.
const economy = revision === "--economy";
const centers = { T20: 8.025, ODI: 5.305, TEST: 3.3 };

function varyEconomy(players, source, center, side) {
	for (const player of players) {
		if (source === "half") {
			player.economy = (center + (player.economy || 8)) / 2;
		} else if (source !== "working") {
			const gap =
				source === "ban-lower" ? -0.25 : source === "eng-lower" ? 0.25 : 0;
			player.economy = center + side * gap;
		}
	}
}

// --league [firstSeed] [strength] plays every unordered pairing, with the same seed range.
// --venue [firstSeed] neutral|first|second|first-pitch|second-pitch [--without-matchups|--without-form]
// SIM_ICC sets the weight for a paired ODI/Test venue sweep.
// --historical firstSeed strength fixtures.json replays dated squads from issue 036.
const venueRun = revision === "--venue";
const sweep = venueRun && process.env.SIM_ICC !== undefined;
const venue = venueRun ? process.argv[5] : "neutral";
if (
	!["neutral", "first", "second", "first-pitch", "second-pitch"].includes(venue)
)
	throw new Error("Expected venue scenario");
const historical = revision === "--historical";
const league = revision === "--league" || venueRun || historical;
const weight = venueRun ? process.env.SIM_ICC : process.argv[5];
const strength = !league
	? 0
	: weight === undefined
		? undefined
		: Number(weight);
if (
	(historical && (strength === undefined || !process.argv[6])) ||
	(league && weight?.trim() === "") ||
	(strength !== undefined && ![0, 0.1, 0.2, 0.3, 0.4].includes(strength))
)
	throw new Error(
		"Expected strength from 0 to 0.4 in steps of 0.1 and a fixture file for historical runs",
	);
const firstSeed = league ? Number(process.argv[4] ?? 1) : 1;
if (!Number.isSafeInteger(firstSeed) || firstSeed < 1)
	throw new Error("Invalid first seed");
function leagueSets() {
	const teams = readdirSync("public/teams")
		.filter((file) => file.endsWith(".json"))
		.sort()
		.map((file) => JSON.parse(readFileSync(`public/teams/${file}`, "utf8")));
	if (venueRun && process.argv[6] === "--without-form") {
		for (const team of teams) delete team.formWindow;
	}
	if (venueRun && process.argv[6] === "--without-matchups") {
		for (const team of teams) {
			for (const xi of Object.values(team.rosters)) {
				for (const player of xi) delete player.matchups;
			}
		}
	}
	return teams.flatMap((a, i) =>
		teams.slice(i + 1).map((b) => [`${a.id}-${b.id}`, [a, b]]),
	);
}

const directory = statSync(revision, { throwIfNoEntry: false })?.isDirectory();
const server = await createServer({
	configFile: false,
	server: { middlewareMode: true, ws: false, hmr: false, watch: null },
	optimizeDeps: { noDiscovery: true },
});
// Keep the delivery RNG aligned with simulations from before issue 018.
function timeRoll(seed, source) {
	if (process.env.SIM_FULL_TIME === "1") return 1;
	let offset = 0;
	for (const char of source)
		offset = (Math.imul(offset, 31) + char.charCodeAt(0)) >>> 0;
	return (seed * 0.61803398875 + offset / 2 ** 32) % 1;
}
const testsOnly = process.env.SIM_TESTS_ONLY === "1";
const originalRandom = Math.random;
try {
	const { GameEngine } = await server.ssrLoadModule(
		"/src/engine/GameEngine.ts",
	);
	const { GameState: state, resetMatchState } = await server.ssrLoadModule(
		"/src/engine/GameState.ts",
	);
	const git = promisify(execFile);
	const teams = async (old) =>
		Promise.all(
			["ban", "eng"].map(async (id) => {
				if (old && directory)
					return JSON.parse(readFileSync(`${revision}/${id}.json`, "utf8"));
				const path = `public/teams/${id}.json`;
				const data = old
					? (
							await git("git", [
								"show",
								"--end-of-options",
								`${revision}:${path}`,
							])
						).stdout
					: readFileSync(path, "utf8");
				return JSON.parse(data);
			}),
		);
	const current = league ? [] : await teams(false);
	const fixtures = historical
		? JSON.parse(readFileSync(process.argv[6], "utf8"))
		: {};
	// Historical profiles have no modern venue, form or ICC data. Scale each
	// independent XI once, then disable the live ICC lookup at roster selection.
	const { ratingModifier } = await server.ssrLoadModule(
		"/src/engine/TeamStrength.ts",
	);
	const sets = historical
		? Object.entries(fixtures).map(([id, [format, host, teams]]) => {
				for (const [i, team] of teams.entries()) {
					const scale =
						1 +
						ratingModifier(team.points, teams[1 - i].points, strength) +
						(team.id === host ? (format === "ODI" ? 0.02 : 0.03) : 0);
					for (const p of team.players) {
						p.battingSkill *= scale;
						p.bowlingSkill *= scale;
					}
				}
				return [id, teams];
			})
		: league
			? leagueSets()
			: economy
				? ["working", "half", "equal", "ban-lower", "eng-lower"].map(
						(source) => [source, current],
					)
				: [
						[directory ? "before" : revision, await teams(true)],
						["working", current],
					];
	console.log(
		"format,source,seed,pitch,toss,first,score1,score2,score3,score4,legalBalls,lastPairBalls,result" +
			(economy || league ? ",runs,wickets" : "") +
			(testsOnly ? ",oversLost" : ""),
	);
	for (const format of testsOnly
		? ["TEST"]
		: !historical && !sweep
			? ["T20", "ODI", "TEST"]
			: ["ODI", "TEST"]) {
		for (let seed = firstSeed; seed < firstSeed + count; seed++) {
			for (const [source, [team1, team2]] of sets) {
				if (historical && fixtures[source][0] !== format) continue;
				// Reset for each pair. The two matches may consume different numbers
				// of random draws once delivery outcomes begin to diverge.
				let value = Math.imul(seed, 2654435761) >>> 0;
				Math.random = () => {
					value = (Math.imul(1664525, value) + 1013904223) >>> 0;
					return value / 2 ** 32;
				};
				resetMatchState();
				const engine = new GameEngine();
				state.format.value = format;
				state.teams.team1Data.value = team1;
				state.teams.team2Data.value = team2;
				state.teams.team1Name.value = team1.name;
				state.teams.team2Name.value = team2.name;
				const host = historical
					? fixtures[source][1]
					: venue === "neutral"
						? "neutral"
						: venue.startsWith("first")
							? team1.id
							: team2.id;
				// In a pitch-only control, pick the XI on neutral ground before setting the city.
				if (!venue.endsWith("-pitch")) state.venue.value = host;
				engine.match.selectRoster(
					format,
					historical ? 0 : strength,
					process.env.SIM_DATE,
				);
				state.venue.value = host;
				engine.match.performToss(timeRoll(seed, source));
				engine.match.startMatch(null, null, () => {});
				if (economy) {
					varyEconomy(
						state.teams.team1.value.players,
						source,
						centers[format],
						1,
					);
					varyEconomy(
						state.teams.team2.value.players,
						source,
						centers[format],
						-1,
					);
				}
				let lastPairBalls = 0;
				for (let i = 0; i < 4000 && !state.matchResult.value; i++) {
					const lastPair = state.wickets.value === 9;
					const before = state.balls.value;
					const inn = state.innings.value;
					engine.playBall();
					if (
						lastPair &&
						(state.innings.value !== inn || state.balls.value > before)
					)
						lastPairBalls++;
				}
				engine.stopMatch();
				if (!state.matchResult.value)
					throw new Error(`Unfinished ${format} match at seed ${seed}`);
				const history = state.history.value;
				const scores = Array.from(
					{ length: 4 },
					(_, i) => history[i]?.score ?? "",
				);
				const balls = history.reduce((n, h) => n + h.overs, 0);
				console.log(
					[
						format,
						source,
						seed,
						state.pitch.value,
						state.tossResult.value,
						history[0].team,
						...scores,
						balls,
						lastPairBalls,
						state.matchResult.value,
						...(economy || league
							? [
									history.reduce((n, h) => n + h.score, 0),
									history.reduce((n, h) => n + h.wickets, 0),
								]
							: []),
						...(testsOnly ? [state.testOversLost.value] : []),
					].join(","),
				);
			}
		}
	}
} finally {
	Math.random = originalRandom;
	await server.close();
}
