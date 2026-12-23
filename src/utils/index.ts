import { TEAMS } from "../data/teams";

export { getColorDistance, getLuminance, isDark } from "./colorUtils";

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function formatOvers(balls: number): string {
	return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export function getTeamFlag(teamId: string): string {
	const id = teamId.toLowerCase();
	return TEAMS.find((t) => t.id === id)?.flag || "🏳️";
}
