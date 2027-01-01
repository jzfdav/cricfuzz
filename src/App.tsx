import { lazy, Suspense } from "preact/compat";
import { useState } from "preact/hooks";
import { ConfigScreen, type Setup } from "./components/ConfigScreen";
import { loadTeams } from "./data/loadTeams";
import { GameState } from "./engine/GameState";

let matchScreenPromise: Promise<typeof import("./MatchScreen")> | null = null;

function loadMatchScreen() {
	matchScreenPromise ??= import("./MatchScreen").catch((err) => {
		matchScreenPromise = null;
		throw err;
	});
	return matchScreenPromise;
}

const SeriesScreen = lazy(() => import("./components/SeriesScreen"));
export function App() {
	const [match, setMatch] = useState<typeof import("./MatchScreen") | null>(
		null,
	);

	const [series, setSeries] = useState<{
		teams: Awaited<ReturnType<typeof loadTeams>>;
		setup: Exclude<Setup, { mode: "quick" }>;
	} | null>(null);
	async function startMatch(ids: string[], setup: Setup) {
		const [session, teams] = await Promise.all([
			loadMatchScreen(),
			loadTeams(...ids),
		]);
		setMatch(session);
		if (setup.mode !== "quick") {
			setSeries({ teams, setup });
			return;
		}
		const { engine } = session;
		engine.match.setTeams(teams[0], teams[1]);
		engine.performToss();
		engine.startMatch(ids[0], ids[1]);
	}

	if (match && series)
		return (
			<Suspense fallback={<p>Loading series…</p>}>
				<SeriesScreen {...series} onExit={() => setSeries(null)} />
			</Suspense>
		);
	if (!match || GameState.view.value === "config")
		return (
			<ConfigScreen
				onStart={startMatch}
				onPrepare={() => void loadMatchScreen()}
			/>
		);

	return <match.MatchScreen />;
}
