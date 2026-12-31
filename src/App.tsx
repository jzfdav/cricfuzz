import { useState } from "preact/hooks";
import { ConfigScreen } from "./components/ConfigScreen";
import { loadTeams } from "./data/loadTeams";
import { GameState } from "./engine/GameState";

export function App() {
	const [match, setMatch] = useState<typeof import("./MatchScreen") | null>(
		null,
	);

	async function startMatch(t1: string, t2: string) {
		const [session, teams] = await Promise.all([
			import("./MatchScreen"),
			loadTeams(t1, t2),
		]);
		const { engine } = session;
		engine.match.setTeams(...teams);
		engine.performToss();
		setMatch(session);
		engine.startMatch(t1, t2);
	}

	if (!match || GameState.view.value === "config")
		return <ConfigScreen onStart={startMatch} />;

	return <match.MatchScreen />;
}
