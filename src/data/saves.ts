import type { LiveMatch } from "../engine/LiveMatch";
import type { Series } from "../engine/Tournament";
import type { TeamData } from "../types";

export type Setup =
	| { mode: "quick" }
	| { mode: "cup" }
	| { mode: "bilateral"; length: number }
	| { mode: "tri"; rounds: 1 | 2 };
export interface Session {
	id: string;
	teams: TeamData[];
	setup: Exclude<Setup, { mode: "quick" }>;
	initial?: Series;
	liveMatch?: LiveMatch;
}
export interface SaveInfo {
	id: string;
	title: string;
	detail: string;
	updated: number;
	complete: boolean;
}

let connection: Promise<IDBDatabase> | undefined;
function database() {
	if (!connection) {
		connection = new Promise<IDBDatabase>((resolve, reject) => {
			const request = indexedDB.open("cricfuzz-competitions", 1);
			request.onupgradeneeded = () => {
				for (const name of ["index", "series", "live"])
					request.result.createObjectStore(name);
			};
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
		connection.catch(() => {
			connection = undefined;
		});
	}
	return connection;
}

async function write(
	id: string,
	info: SaveInfo | null,
	session?: Session,
	live?: LiveMatch,
) {
	const db = await database();
	return new Promise<void>((resolve, reject) => {
		const tx = db.transaction(["index", "series", "live"], "readwrite");
		tx.oncomplete = () => resolve();
		tx.onabort = () => reject(tx.error);
		try {
			if (!info) {
				for (const name of tx.objectStoreNames) tx.objectStore(name).delete(id);
				return;
			}
			tx.objectStore("index").put(info, id);
			if (session) tx.objectStore("series").put(session, id);
			if (live) tx.objectStore("live").put(live, id);
			else tx.objectStore("live").delete(id);
		} catch (error) {
			tx.abort();
			reject(error);
		}
	});
}

export function saveSeries(
	session: Session,
	series: Series,
	total: number,
	live?: LiveMatch,
	deliveryOnly = false,
) {
	const { id, teams, setup } = session;
	const played = series.fixtures.filter((f) => f.result).length;
	const mode =
		series.kind === "cup"
			? "World Cup"
			: series.kind === "tri"
				? "Tri-series"
				: "Bilateral series";
	const title = `${series.fixtures[0].format} · ${mode}`;
	const names = series.kind === "cup" ? "" : `${series.teams.join(" vs ")} · `;
	const detail = `${names}${played}/${total} played${live ? " · In progress" : ""}`;
	// A live delivery changes only the active match, never the archive of prior scorecards.
	return write(
		id,
		{ id, title, detail, updated: Date.now(), complete: played === total },
		deliveryOnly ? undefined : { id, teams, setup, initial: series },
		live,
	);
}

export const deleteSave = (id: string) => write(id, null);
export async function listSaves(): Promise<SaveInfo[]> {
	const db = await database();
	return new Promise((resolve, reject) => {
		const request = db.transaction("index").objectStore("index").getAll();
		request.onsuccess = () =>
			resolve(request.result.sort((a, b) => b.updated - a.updated));
		request.onerror = () => reject(request.error);
	});
}
export async function readSave(id: string): Promise<Session> {
	const db = await database();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(["series", "live"]);
		const saved = tx.objectStore("series").get(id);
		const live = tx.objectStore("live").get(id);
		tx.onabort = () => reject(tx.error);
		tx.oncomplete = () => {
			const session: Session = saved.result;
			if (
				session?.id !== id ||
				!session.initial?.fixtures?.length ||
				session.initial.kind !== session.setup?.mode ||
				!session.teams?.length
			) {
				reject(new Error("Invalid competition save"));
				return;
			}
			resolve({ ...session, liveMatch: live.result });
		};
	});
}
