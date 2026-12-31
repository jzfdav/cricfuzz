import { computed, signal } from "@preact/signals";
import type {
	CommentaryEntry,
	MatchHistoryEntry,
	Player,
	Squad,
	TeamData,
} from "../types";
import { emptyExtras } from "../types";
import { formatOvers } from "../utils";
import { type Venue, venueName } from "./Venue";

export type FormatType = "T20" | "ODI" | "TEST";
export type PitchType = "Green" | "Dry" | "Balanced" | "Flat" | "Dusty";

export interface PhaseConfig {
	name: string;
	start: number;
	end: number;
	agg: number;
	bound: number;
	wick: number;
	dot: number;
}

interface FormatConfig {
	balls: number;
	innings: number;
	aggMod: number;
	boundaryMod: number;
	wicketMod: number;
	dotMod: number;
	phases?: {
		[key in FormatType]?: PhaseConfig[];
	};
}

export function createEmptyPlayer(name: string): Player {
	return {
		name,
		role: "Batter",
		battingSkill: 0,
		bowlingSkill: 0,
		batStats: {
			runs: 0,
			balls: 0,
			fours: 0,
			sixes: 0,
			entered: false,
			out: false,
		},
		bowlStats: { runsConceded: 0, wicketsTaken: 0, maidens: 0, balls: 0 },
	};
}

export const GameState = {
	// Configuration
	format: signal<FormatType>("T20"),
	testOversLost: signal(0),
	venue: signal<Venue>("neutral"),
	pitch: signal<PitchType>("Balanced"),
	teams: {
		team1: signal<TeamStructure | null>(null),
		team2: signal<TeamStructure | null>(null),
		team1Data: signal<TeamData | null>(null), // Raw Data
		team2Data: signal<TeamData | null>(null), // Raw Data
		team1Name: signal<string>(""),
		team2Name: signal<string>(""),
	},

	// Configs
	formatConfigs: {
		T20: {
			balls: 120,
			innings: 2,
			aggMod: 1.1,
			boundaryMod: 1.1,
			wicketMod: 1.1,
			dotMod: 0.9,
		},
		ODI: {
			balls: 300,
			innings: 2,
			aggMod: 1.0,
			boundaryMod: 1.05,
			wicketMod: 0.65,
			dotMod: 0.9,
		},
		TEST: {
			balls: 450 * 6,
			innings: 4,
			aggMod: 0.75,
			boundaryMod: 0.85,
			wicketMod: 0.78,
			dotMod: 1.15,
		},
		phases: {
			T20: [
				{
					name: "Powerplay",
					start: 0,
					end: 5,
					agg: 1.2,
					bound: 1.2,
					wick: 1.0,
					dot: 1.1,
				},
				{
					name: "Middle Overs",
					start: 6,
					end: 15,
					agg: 0.9,
					bound: 0.8,
					wick: 0.8,
					dot: 0.9,
				},
				{
					name: "Death Overs",
					start: 16,
					end: 20,
					agg: 1.4,
					bound: 1.3,
					wick: 1.5,
					dot: 0.8,
				},
			],
			ODI: [
				{
					name: "Powerplay 1",
					start: 0,
					end: 9,
					agg: 1.1,
					bound: 1.0,
					wick: 1.2,
					dot: 1.1,
				},
				{
					name: "Powerplay 2",
					start: 10,
					end: 39,
					agg: 0.9,
					bound: 0.7,
					wick: 0.8,
					dot: 1.3,
				},
				{
					name: "Powerplay 3",
					start: 40,
					end: 49,
					agg: 1.5,
					bound: 1.4,
					wick: 1.5,
					dot: 0.8,
				},
			],
			TEST: [], // No explicit phases for now
		},
	} as Record<FormatType, FormatConfig> & {
		phases: Record<FormatType, PhaseConfig[]>;
	},

	// Dynamic Game State
	view: signal<"config" | "live" | "result">("config"),
	isRunning: signal<boolean>(false),
	speed: signal<number>(50),

	totalTeam1Score: signal<number>(0), // Cumulative across innings
	totalTeam2Score: signal<number>(0), // Cumulative across innings

	innings: signal<number>(1),
	score: signal<number>(0),
	extras: signal(emptyExtras()),
	freeHit: signal(false),
	wickets: signal<number>(0),
	balls: signal<number>(0),
	target: signal<number | null>(null),

	// Current Players
	// Using explicit defined objects to avoid empty init issues
	striker: signal<Player>(createEmptyPlayer("Striker")),
	nonStriker: signal<Player>(createEmptyPlayer("Non-Striker")),
	bowler: signal<string>(""),

	// Active Teams
	battingTeamName: signal<string>(""),
	bowlingTeamName: signal<string>(""),
	battingSquad: signal<Squad>([]),
	bowlingSquad: signal<Squad>([]),

	// Events & History
	timeline: signal<TimelineEntry[]>([]),
	commentary: signal<CommentaryEntry[]>([]),
	history: signal<MatchHistoryEntry[]>([]),
	inningsTimeline: signal<{ over: number; score: number; wickets: number }[]>(
		[],
	),
	winProbability: signal<number>(50),

	// Status Flags
	lastOverWasMaiden: signal<boolean>(false),
	lastMilestone: signal<string | null>(null),
	matchResult: signal<string | null>(null),
	tossResult: signal<string>(""),
	allOut: signal<boolean>(false),
	overRuns: signal<number>(0),
	overConceded: signal(0),
	nextBatterIndex: signal<number>(2),

	// Real-time Visualization
	currentMindset: signal<"Defensive" | "Balanced" | "Attacking">("Balanced"),
	lastEvent: signal<{
		type: "wicket" | "four" | "six" | null;
		timestamp: number;
	} | null>(null),
	immersiveEffects: signal<boolean>(true),
};

export interface TimelineEntry {
	id: number;
	value: string | number;
}

export interface TeamStructure {
	id: string; // Added id
	name: string;
	color?: string;
	players: Player[];
}

// Computed Helpers
export const currentOver = computed(() => formatOvers(GameState.balls.value));

export const runRate = computed(() => {
	const b = GameState.balls.value;
	if (b === 0) return "0.00";
	return (GameState.score.value / (b / 6)).toFixed(2);
});

export const ballsRemaining = computed(() => {
	const format = GameState.format.value;
	const totalBalls =
		GameState.formatConfigs[format].balls -
		(format === "TEST" ? GameState.testOversLost.value * 6 : 0);
	const prior =
		format === "TEST"
			? GameState.history.value
					.slice(0, GameState.innings.value - 1)
					.reduce((sum, inn) => sum + inn.overs, 0)
			: 0;
	return Math.max(0, totalBalls - prior - GameState.balls.value);
});

// Use the actual batting sequence, including a team batting twice in a follow-on.
// History can already contain the current innings during the result transition.
export const testPosition = computed(() => {
	const previous = GameState.history.value.slice(
		0,
		GameState.innings.value - 1,
	);
	const batting = GameState.battingTeamName.value;
	const lead = previous.reduce(
		(total, entry) =>
			total + (entry.team === batting ? entry.score : -entry.score),
		GameState.score.value,
	);
	const runs = Math.abs(lead);
	const status =
		lead === 0
			? "Scores level"
			: `${batting} ${lead > 0 ? "lead" : "trail"} by ${runs} ${runs === 1 ? "run" : "runs"}`;
	const followingOn =
		GameState.innings.value === 3 && previous[1]?.team === batting;
	return { previous, lead, status, followingOn };
});

export const requiredRunRate = computed(() => {
	const target = GameState.target.value;
	if (target === null) return null;
	const runsNeeded = Math.max(0, target - GameState.score.value);
	const b = ballsRemaining.value;
	if (b === 0) return runsNeeded > 0 ? "∞" : "0.00";
	return ((runsNeeded / b) * 6).toFixed(2);
});

export const currentPhase = computed(() => {
	const format = GameState.format.value;
	const b = GameState.balls.value;
	const cov = Math.floor(b / 6);
	const phases = GameState.formatConfigs.phases[format]; // Using direct access since we typed it

	if (!phases) return null;
	const p = phases.find((ph) => cov >= ph.start && cov <= ph.end);
	return p ? p.name : null;
});

export function resetMatchState() {
	GameState.testOversLost.value = 0;
	GameState.venue.value = "neutral";
	GameState.score.value = 0;
	GameState.extras.value = emptyExtras();
	GameState.freeHit.value = false;
	GameState.wickets.value = 0;
	GameState.balls.value = 0;
	GameState.innings.value = 1;
	GameState.timeline.value = [];
	GameState.commentary.value = [];
	GameState.matchResult.value = null;
	GameState.history.value = [];
	GameState.inningsTimeline.value = [];
	GameState.totalTeam1Score.value = 0;
	GameState.totalTeam2Score.value = 0;
	GameState.target.value = null;
	GameState.winProbability.value = 50;
	GameState.tossResult.value = "";
	GameState.battingTeamName.value = "";
	GameState.bowlingTeamName.value = "";
	GameState.battingSquad.value = [];
	GameState.bowlingSquad.value = [];
	GameState.lastMilestone.value = null;
	GameState.allOut.value = false;
	GameState.overRuns.value = 0;
	GameState.overConceded.value = 0;
	GameState.lastOverWasMaiden.value = false;
	GameState.nextBatterIndex.value = 2;
	GameState.striker.value = createEmptyPlayer("Striker");
	GameState.nonStriker.value = createEmptyPlayer("Non-Striker");
	GameState.bowler.value = "";
	GameState.currentMindset.value = "Balanced";
	GameState.lastEvent.value = null;
}

export function resetPlayerStats(p: Player) {
	p.batStats = {
		runs: 0,
		balls: 0,
		fours: 0,
		sixes: 0,
		entered: false,
		out: false,
	};
	p.bowlStats = { runsConceded: 0, wicketsTaken: 0, maidens: 0, balls: 0 };
}

export const matchConditions = computed(() => {
	const venue = GameState.venue.value;
	const host = [GameState.teams.team1.value, GameState.teams.team2.value].find(
		(t) => t?.id.toUpperCase() === venue,
	);
	return [
		venueName(venue),
		host && `${host.name} home`,
		`${GameState.pitch.value} pitch`,
	]
		.filter(Boolean)
		.join(" · ");
});
