import { lazy, Suspense } from "preact/compat";
import { useEffect, useState } from "preact/hooks";
import { CommentaryFeed } from "./components/CommentaryFeed";
import { Controls } from "./components/Controls";
import { EffectsOverlay, ShakeWrapper } from "./components/EffectsOverlay";
import { Scoreboard } from "./components/Scoreboard";
import { GameEngine } from "./engine/GameEngine";
import { GameState } from "./engine/GameState";

export const engine = new GameEngine();

const ResultScreen = lazy(() => import("./components/ResultScreen"));

export function MatchScreen() {
	const view = GameState.view.value;
	const [hidden, setHidden] = useState(document.hidden);
	useEffect(() => {
		const sync = () => setHidden(document.hidden);
		document.addEventListener("visibilitychange", sync);
		sync();
		return () => document.removeEventListener("visibilitychange", sync);
	}, []);

	if (view === "result") {
		return (
			<Suspense
				fallback={
					<p role="status" className="p-10 text-center">
						Loading results…
					</p>
				}
			>
				<ResultScreen engine={engine} />
			</Suspense>
		);
	}

	// Live View
	if (!GameState.teams.team1.value)
		return (
			<div className="p-10 text-center text-amber-500">Initializing...</div>
		);

	return (
		<ShakeWrapper>
			<div className="flex flex-col h-screen bg-[#0B0E14] text-white">
				<EffectsOverlay />
				<Scoreboard hidden={hidden} />
				{!hidden && <CommentaryFeed />}
				<div className="p-4 bg-[#0B0E14] border-t border-gray-800">
					<Controls engine={engine} />
				</div>
			</div>
		</ShakeWrapper>
	);
}
