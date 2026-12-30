export interface BatStats {
	entered: boolean;
	runs: number;
	balls: number;
	fours: number;
	sixes: number;
	out: boolean;
}

export interface BowlStats {
	runsConceded: number;
	wicketsTaken: number;
	maidens: number;
	balls: number;
}

export interface MatchupWeights {
	boundary: number;
	wicket: number;
}

export interface Player {
	form?: Partial<
		Pick<Player, "battingSkill" | "bowlingSkill" | "aggression" | "economy">
	>;
	matchups?: {
		Pace: MatchupWeights;
		Spin: MatchupWeights;
		bowlers?: Record<string, MatchupWeights>;
	};
	name: string;
	role: "Batter" | "Bowler" | "All-Rounder" | "WicketKeeper";
	battingSkill: number;
	bowlingSkill: number;
	bowlingStyle?: "Pace" | "Spin";
	aggression?: number;
	economy?: number;
	batStats: BatStats;
	bowlStats: BowlStats;
}

export type Squad = Player[];

export interface Rosters {
	t20: Squad;
	odi: Squad;
	test: Squad;
}

export interface VenueProfile {
	date: string;
	flatThreshold: number;
	opponents: Record<string, { home: number; away: number; neutral: number }>;
}

export interface TeamData {
	formWindow?: { from: string; until: string };
	conditions?: Record<"T20" | "ODI" | "TEST", VenueProfile>;
	id: string;
	name: string;
	color: string;
	players?: Squad; // Legacy support or default
	rosters?: Rosters; // New structure
}

export const emptyExtras = () => ({ Wd: 0, Nb: 0, B: 0, Lb: 0 });
export type Extras = ReturnType<typeof emptyExtras>;
export interface MatchHistoryEntry {
	extras: Extras;
	team: string;
	score: number;
	wickets: number;
	overs: number;
	timeline: { over: number; score: number; wickets: number }[]; // Graph data

	batting: Squad;
	bowling: Squad;
}

export interface CommentaryEntry {
	id: number;
	text: string;
	type:
		| "event"
		| "wicket"
		| "boundary"
		| "milestone"
		| "info"
		| "intro"
		| "maiden"
		| "four"
		| "six"
		| "dot"
		| "run";

	over: string;
}
