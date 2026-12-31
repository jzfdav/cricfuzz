import { Pause, Play, Zap } from "lucide-preact";
import type { GameEngine } from "../engine/GameEngine";
import { GameState } from "../engine/GameState";
import { VoiceCommentary } from "./VoiceCommentary";

interface ControlsProps {
	engine: GameEngine;
}

export function Controls({ engine }: ControlsProps) {
	const speed = GameState.speed.value;
	const isRunning = GameState.isRunning.value;
	const effects = GameState.immersiveEffects.value;

	// Map speed to label (1=Slow, 100=Fast)
	const speedLabel = speed < 30 ? "Slow" : speed > 70 ? "Fast" : "Normal";

	return (
		<div className="relative">
			<div className="controls-enter flex items-center gap-4 bg-[#161B22] sm:bg-[#161B22]/90 sm:backdrop-blur-md p-3 rounded-2xl border border-white/10 sm:shadow-2xl">
				{/* Speed Control Section - Redesigned */}
				<div className="min-w-0 grow flex flex-col gap-1 px-2">
					<div className="flex justify-between items-center">
						<span className="text-[9px] uppercase text-gray-400 font-black tracking-widest">
							<span className="hidden sm:inline">Simulation </span>Speed
						</span>
						<span
							key={speedLabel}
							className="speed-label text-[10px] text-amber-500 font-black uppercase tracking-tighter"
						>
							{speedLabel}
						</span>
					</div>
					<input
						type="range"
						min="1"
						max="100"
						value={speed}
						onInput={(e) =>
							engine.setSpeed(
								Number.parseInt((e.target as HTMLInputElement).value, 10),
							)
						}
						className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-amber-500 hover:accent-amber-400 transition-all"
					/>
				</div>

				{/* Actions Section */}
				<div className="flex items-center gap-2">
					<VoiceCommentary />
					{/* Effects Toggle - Icon based */}
					<button
						type="button"
						onClick={() => {
							GameState.immersiveEffects.value =
								!GameState.immersiveEffects.value;
							GameState.lastEvent.value = null;
						}}
						className={`p-2.5 rounded-xl border transition-all motion-safe:hover:scale-105 motion-safe:active:scale-90 ${
							effects
								? "bg-amber-500/20 border-amber-500/50 text-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
								: "bg-gray-800/50 border-gray-700 text-gray-500"
						} `}
						title={effects ? "Effects On" : "Effects Off"}
					>
						<Zap size={20} fill={effects ? "currentColor" : "none"} />
					</button>

					{/* Play/Pause Button - Icon based */}
					<button
						type="button"
						onClick={() =>
							isRunning ? engine.stopMatch() : engine.resumeMatch()
						}
						className={`p-3 rounded-xl font-black transition-all motion-safe:hover:scale-105 motion-safe:active:scale-90 shadow-lg ${
							isRunning
								? "bg-red-500/10 text-red-500 border border-red-500/30 hover:bg-red-500/20"
								: "bg-emerald-500 text-black hover:bg-emerald-400 border border-emerald-400/50"
						} `}
						title={isRunning ? "Pause" : "Play"}
					>
						<span aria-hidden="true" className="playback-icon">
							<Pause
								size={24}
								fill="currentColor"
								className={isRunning ? "" : "inactive"}
							/>
							<Play
								size={24}
								fill="currentColor"
								className={isRunning ? "inactive" : ""}
							/>
						</span>
					</button>
				</div>
			</div>
		</div>
	);
}
