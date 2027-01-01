import { lazy, Suspense } from "preact/compat";
import { useEffect, useState } from "preact/hooks";
import { CommentaryFeed } from "./components/CommentaryFeed";
import { Controls } from "./components/Controls";
import { EffectsOverlay, ShakeWrapper } from "./components/EffectsOverlay";
import { Scoreboard } from "./components/Scoreboard";
import type { MatchResult } from "./engine/Competition";
import { GameEngine } from "./engine/GameEngine";
import { GameState } from "./engine/GameState";

export const engine = new GameEngine();

const ResultScreen = lazy(() => import("./components/ResultScreen"));

export function MatchScreen({
	archive,
	onBack,
	label,
	onSaveExit,
	saveFailed,
}: {
	archive?: MatchResult;
	onBack?: () => void;
	label?: string;
	onSaveExit?: () => void;
	saveFailed?: boolean;
}) {
	const view = GameState.view.value;
	const [hidden, setHidden] = useState(document.hidden);
	useEffect(() => {
		const sync = () => setHidden(document.hidden);
		document.addEventListener("visibilitychange", sync);
		sync();
		return () => document.removeEventListener("visibilitychange", sync);
	}, []);

	const completed = archive ?? (view === "result" ? engine.match.result : null);
	if (completed) {
		return (
			<Suspense
				fallback={
					<p role="status" className="p-10 text-center">
						Loading results…
					</p>
				}
			>
				<ResultScreen engine={engine} match={completed} onBack={onBack} />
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
					{label && (
						<div className="flex justify-between items-center text-xs font-bold mb-2 text-gray-400">
							<span>{label}</span>
							<button
								type="button"
								className="text-gray-200 px-1"
								disabled={!!GameState.matchResult.value}
								onClick={onSaveExit}
							>
								Save &amp; exit
							</button>
							<button
								type="button"
								className="text-amber-500 p-2"
								disabled={!!GameState.matchResult.value}
								onClick={() => engine.finishMatch()}
							>
								Simulate to end →
							</button>
						</div>
					)}
					{saveFailed && (
						<p role="alert" className="text-xs text-red-400">
							Autosave failed. Check browser storage.
						</p>
					)}
					<Controls engine={engine} />
				</div>
			</div>
		</ShakeWrapper>
	);
}
