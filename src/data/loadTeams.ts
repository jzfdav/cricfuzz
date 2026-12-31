import type { TeamData } from "../types";

async function fetchTeam(id: string): Promise<TeamData> {
	const version = import.meta.env.PROD && __ROSTER_VERSIONS__[id];
	const response = await fetch(
		`${import.meta.env.BASE_URL}teams/${id}.json${version ? `?v=${version}` : ""}`,
	);
	if (!response.ok) throw new Error(`Failed to load team ${id}`);
	return response.json();
}

export function loadTeams(t1Id: string, t2Id: string) {
	return Promise.all([fetchTeam(t1Id), fetchTeam(t2Id)]);
}
