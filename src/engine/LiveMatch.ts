import { batch } from "@preact/signals";
import type { TeamData } from "../types";
import type { GameEngine } from "./GameEngine";
import { GameState } from "./GameState";

// IndexedDB clones the whole object graph together, retaining shared player
// references between the active batters, squads and team scorecards.
const {
	teams,
	formatConfigs: _configs,
	view: _view,
	isRunning: _running,
	matchResult: _result,
	lastEvent: _event,
	...fields
} = GameState;
const { team1Data: _first, team2Data: _second, ...activeTeams } = teams;
const signals = { ...fields, ...activeTeams };
type Values = { [K in keyof typeof signals]: (typeof signals)[K]["value"] };
const keys = Object.keys(signals) as (keyof Values)[];

export function liveSnapshot(engine: GameEngine) {
	const values = Object.fromEntries(
		keys.map((k) => [k, signals[k].peek()]),
	) as Values;
	return { values, spells: engine.stats.bowlingEngine.snapshot() };
}
export type LiveMatch = ReturnType<typeof liveSnapshot>;

export function restoreLive(
	engine: GameEngine,
	live: LiveMatch,
	participants: TeamData[],
) {
	const { values, spells } = live;
	const first = participants.find((t) => t.name === values.team1Name);
	const second = participants.find((t) => t.name === values.team2Name);
	if (
		!first ||
		!second ||
		!values.battingSquad.includes(values.striker) ||
		!values.battingSquad.includes(values.nonStriker) ||
		!values.bowlingSquad.some((p) => p.name === values.bowler) ||
		!(spells instanceof Map) ||
		keys.some((k) => !(k in values))
	)
		throw new Error("Invalid live match");
	batch(() => {
		engine.resetToConfig();
		teams.team1Data.value = first;
		teams.team2Data.value = second;
		for (const k of keys) signals[k].value = values[k];
		engine.stats.bowlingEngine.restore(spells);
		engine.match.resumeCommentary();
		GameState.view.value = "live";
	});
}
