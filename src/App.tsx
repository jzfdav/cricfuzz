import { useState } from "preact/hooks";
import { ConfigScreen } from "./components/ConfigScreen";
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

export function App() {
	const [match, setMatch] = useState<typeof import("./MatchScreen") | null>(
		null,
	);

	async function startMatch(t1: string, t2: string) {
		const [session, teams] = await Promise.all([
			loadMatchScreen(),
			loadTeams(t1, t2),
		]);
		const { engine } = session;
		engine.match.setTeams(...teams);
		engine.performToss();
		setMatch(session);
		engine.startMatch(t1, t2);
	}

	if (!match || GameState.view.value === "config")
		return (
			<ConfigScreen
				onStart={startMatch}
				onPrepare={() => void loadMatchScreen()}
			/>
		);

	return <match.MatchScreen />;
}
