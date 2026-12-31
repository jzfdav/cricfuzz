import type { TeamData } from "../types";

const teamCache = new Map<
	string,
	{ controlled: boolean; promise: Promise<TeamData> }
>();

function fetchTeam(id: string): Promise<TeamData> {
	const controlled =
		typeof navigator === "undefined" ||
		!("serviceWorker" in navigator) ||
		!!navigator.serviceWorker.controller;
	const cached = teamCache.get(id);
	if (cached && (cached.controlled || !controlled)) {
		return cached.promise;
	}
	const version = import.meta.env.PROD && __ROSTER_VERSIONS__[id];
	const promise = fetch(
		`${import.meta.env.BASE_URL}teams/${id}.json${version ? `?v=${version}` : ""}`,
	)
		.then((response) => {
			if (!response.ok) throw new Error(`Failed to load team ${id}`);
			return response.json() as Promise<TeamData>;
		})
		.catch((err) => {
			if (teamCache.get(id)?.promise === promise) teamCache.delete(id);
			throw err;
		});
	teamCache.set(id, { controlled, promise });
	return promise;
}

export function loadTeams(t1Id: string, t2Id: string) {
	return Promise.all([fetchTeam(t1Id), fetchTeam(t2Id)]);
}

export function prefetchTeams(t1Id: string, t2Id: string) {
	void fetchTeam(t1Id).catch(() => {});
	void fetchTeam(t2Id).catch(() => {});
}
