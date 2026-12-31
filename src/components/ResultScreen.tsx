import { useMemo, useState } from "preact/hooks";
import type { GameEngine } from "../engine/GameEngine";
import { GameState, matchConditions } from "../engine/GameState";
import type { MatchHistoryEntry, Player } from "../types";
import { formatOvers, getTeamFlag } from "../utils";
import { WormGraph } from "./WormGraph";

interface ResultScreenProps {
	engine: GameEngine;
}

export default function ResultScreen({ engine }: ResultScreenProps) {
	const result = GameState.matchResult.value || "Match Ended";
	const history = GameState.history.value;
	const [expanded, setExpanded] = useState<number | null>(null); // Index of expanded card
	const [graphPair, setGraphPair] = useState<0 | 2>(0);
	const performers = useMemo(() => aggregatePerformers(history), [history]);
	const topPerformers = useMemo(
		() => getTopPerformers(performers),
		[performers],
	);

	// Helper safely access team data even if history is partial
	const t1Name = GameState.teams.team1Name.value;
	const t2Name = GameState.teams.team2Name.value;
	const t1Id = GameState.teams.team1.value?.id || "";
	const t2Id = GameState.teams.team2.value?.id || "";

	return (
		<div className="min-h-screen p-6 flex flex-col items-center animate-fade-in bg-[#0B0E14] text-white">
			<div className="text-center mt-10 mb-8">
				<h2 className="text-xs uppercase tracking-[0.3em] text-amber-500 font-bold mb-2">
					Match Finished
				</h2>
				<h1 className="text-3xl font-black italic mb-2">{result}</h1>
				<p className="text-xs text-gray-400 italic mb-4">
					{GameState.tossResult.value} •{" "}
					<span className="text-gray-500">
						{matchConditions.value}
						{GameState.format.value === "TEST" &&
							GameState.testOversLost.value > 0 &&
							` · ${GameState.testOversLost.value} overs lost`}
					</span>
				</p>
				<div className="max-w-xl mx-auto p-4 bg-gray-800/30 rounded-xl border border-gray-800">
					<p className="text-sm text-gray-300 font-medium italic leading-relaxed">
						{getMatchDescription(
							performers,
							t1Name,
							t2Name,
							GameState.format.value,
						)}
					</p>
				</div>
			</div>

			{/* Top Performers Summary */}
			<div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
				<div className="bg-[#161B22] p-4 rounded-xl border border-gray-800">
					<h3 className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-3 border-b border-gray-700 pb-2">
						Best Batters
					</h3>
					<div className="space-y-2">
						{topPerformers.batters.slice(0, 3).map((p, i) => (
							<div
								key={i}
								className="flex justify-between items-center gap-3 text-xs"
							>
								<span
									className={`min-w-0 break-words ${i === 0 ? "text-white font-bold" : "text-gray-400"}`}
								>
									{p.name}
								</span>
								<span className="shrink-0 whitespace-nowrap font-mono text-gray-300">
									{p.batStats.runs}{" "}
									<span className="text-[9px] text-gray-600">
										({p.batStats.balls})
									</span>
								</span>
							</div>
						))}
					</div>
				</div>
				<div className="bg-[#161B22] p-4 rounded-xl border border-gray-800">
					<h3 className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-3 border-b border-gray-700 pb-2">
						Best Bowlers
					</h3>
					<div className="space-y-2">
						{topPerformers.bowlers.slice(0, 3).map((p, i) => (
							<div
								key={i}
								className="flex justify-between items-center gap-3 text-xs"
							>
								<span
									className={`min-w-0 break-words ${i === 0 ? "text-white font-bold" : "text-gray-400"}`}
								>
									{p.name}
								</span>
								<span className="shrink-0 whitespace-nowrap font-mono text-gray-300">
									{p.bowlStats.wicketsTaken}/{p.bowlStats.runsConceded}{" "}
									<span className="text-[9px] text-gray-600">
										({formatOvers(p.bowlStats.balls)})
									</span>
								</span>
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Match Analysis Graph */}
			{history.length >= 1 &&
				(() => {
					const hasSecondPair = history.length > 2;
					const pairStart = hasSecondPair ? graphPair : 0;
					const inn1 = history[pairStart];
					const inn2 = history[pairStart + 1]; // might be undefined
					if (!inn1) return null;

					// Determine colors based on which team played which innings
					const isT1Inn1 = inn1.team === t1Name;
					const inn1Color = isT1Inn1
						? GameState.teams.team1.value?.color || "#60a5fa"
						: GameState.teams.team2.value?.color || "#ecc94b";

					const isT1Inn2 = inn2 ? inn2.team === t1Name : false;
					const inn2Color = inn2
						? isT1Inn2
							? GameState.teams.team1.value?.color || "#60a5fa"
							: GameState.teams.team2.value?.color || "#ecc94b"
						: undefined;

					return (
						<div className="w-full max-w-2xl mb-6">
							{hasSecondPair && (
								<div className="flex justify-center gap-2 mb-2">
									<button
										type="button"
										onClick={() => setGraphPair(0)}
										className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors ${
											graphPair === 0
												? "bg-amber-500/20 text-amber-400 border-amber-500/40"
												: "bg-gray-800/50 text-gray-400 border-gray-700 hover:text-white"
										}`}
									>
										1st vs 2nd Innings
									</button>
									<button
										type="button"
										onClick={() => setGraphPair(2)}
										className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors ${
											graphPair === 2
												? "bg-amber-500/20 text-amber-400 border-amber-500/40"
												: "bg-gray-800/50 text-gray-400 border-gray-700 hover:text-white"
										}`}
									>
										3rd vs 4th Innings
									</button>
								</div>
							)}
							<WormGraph
								data={[
									{ over: 0, score: 0, wickets: 0 },
									...(inn1.timeline || []),
								]}
								targetData={
									inn2
										? [
												{ over: 0, score: 0, wickets: 0 },
												...(inn2.timeline || []),
											]
										: null
								}
								totalOvers={
									GameState.formatConfigs[GameState.format.value].balls / 6
								}
								color={inn1Color}
								legend={{
									main: inn1.team,
									target: inn2?.team,
									mainColor: inn1Color,
									targetColor: inn2Color || "#555",
								}}
							/>
						</div>
					);
				})()}

			<div className="w-full max-w-2xl space-y-6 grow overflow-y-auto pb-10">
				{history.map((inn, i) => {
					const isExpanded = expanded === i;
					// Determine team name and flag for this innings
					// Note: history[0] is innings 1 (team1 usually, unless chased?), history[1] is innings 2
					// Actually, innings 1 is always the team that batted first.
					const isTeam1Innings = inn.team === t1Name;
					const flag = isTeam1Innings ? getTeamFlag(t1Id) : getTeamFlag(t2Id);

					return (
						<div
							key={i}
							className="bg-[#161B22] rounded-2xl border border-gray-800 overflow-hidden transition-all duration-300"
						>
							{/* biome-ignore lint/a11y/useSemanticElements: Interactive container cannot be a button due to nested buttons */}
							<div
								onClick={() => setExpanded(isExpanded ? null : i)}
								onKeyDown={(e) =>
									(e.key === "Enter" || e.key === " ") &&
									setExpanded(isExpanded ? null : i)
								}
								role="button"
								tabIndex={0}
								className="w-full text-left bg-gray-800/50 p-4 flex justify-between items-center border-b border-gray-700 cursor-pointer hover:bg-gray-800 transition-colors"
							>
								<div className="flex items-center gap-3">
									<span className="text-2xl">{flag}</span>
									<div>
										<h3 className="font-black text-amber-500 uppercase tracking-widest text-[10px] mb-1">
											{inn.team}
										</h3>
										<p className="text-[9px] text-gray-400 uppercase font-bold">
											{["1st", "2nd", "3rd", "4th"][i] || `${i + 1}th`} INNINGS
										</p>
									</div>
								</div>
								<div className="text-right">
									<span className="mono font-black text-2xl text-white">
										{inn.score}/{inn.wickets}
									</span>
									<p className="text-[10px] text-gray-500 mono">
										{formatOvers(inn.overs)} OVS · Extras{" "}
										{Object.values(inn.extras).reduce((sum, n) => sum + n, 0)} (
										{Object.entries(inn.extras)
											.map(([key, n]) => `${key} ${n}`)
											.join(", ")}
										)
									</p>
								</div>
							</div>

							{/* Scorecard Grid - Visible only when expanded */}
							{isExpanded && (
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 text-xs text-gray-400 animate-fade-in-down">
									<div>
										<p className="mb-2 font-bold uppercase text-[10px] text-amber-500/80">
											Batting
										</p>
										{inn.batting.map((p) => (
											<div
												key={p.name}
												className={`flex justify-between border-b border-gray-800 py-1 ${p.batStats.out ? "text-gray-500" : "text-white"}`}
											>
												<span>
													{p.name}{" "}
													{p.batStats.entered && !p.batStats.out ? "*" : ""}
												</span>
												<span className="font-mono">
													{p.batStats.entered
														? `${p.batStats.runs} (${p.batStats.balls})`
														: "DNB"}
												</span>
											</div>
										))}
									</div>
									<div>
										<p className="mb-2 font-bold uppercase text-[10px] text-amber-500/80">
											Bowling
										</p>
										{inn.bowling
											.filter(
												(p) =>
													p.bowlStats.balls > 0 || p.bowlStats.runsConceded > 0,
											)
											.sort(
												(a, b) =>
													b.bowlStats.wicketsTaken - a.bowlStats.wicketsTaken ||
													a.bowlStats.runsConceded - b.bowlStats.runsConceded,
											)
											.map((p) => (
												<div
													key={p.name}
													className="flex justify-between border-b border-gray-800 py-1"
												>
													<span>{p.name}</span>
													<span className="font-mono text-white">
														{p.bowlStats.wicketsTaken}-
														{p.bowlStats.runsConceded}{" "}
														<span className="text-gray-600 text-[9px]">
															({formatOvers(p.bowlStats.balls)})
														</span>
													</span>
												</div>
											))}
									</div>
								</div>
							)}

							<button
								type="button"
								onClick={() => setExpanded(isExpanded ? null : i)}
								className="w-full bg-gray-900/50 p-2 text-center text-[10px] uppercase font-bold text-gray-500 hover:text-white cursor-pointer transition-colors"
							>
								{isExpanded ? "Collapse Scorecard" : "View Full Scorecard"}
							</button>
						</div>
					);
				})}
			</div>

			<div className="w-full max-w-md flex flex-col gap-3 mb-10">
				<button
					type="button"
					onClick={() => engine.rematch()}
					className="w-full bg-emerald-500 text-black py-4 rounded-xl font-black uppercase tracking-widest text-sm active:scale-95 transition-transform shadow-lg hover:shadow-emerald-500/20"
				>
					Rematch (Same Teams)
				</button>
				<button
					type="button"
					onClick={() => engine.resetToConfig()}
					className="w-full bg-gray-800 text-gray-400 py-3 rounded-xl font-bold uppercase tracking-widest text-xs active:scale-95 transition-transform hover:bg-gray-700 hover:text-white"
				>
					New Simulation
				</button>
			</div>
		</div>
	);
}

function aggregatePerformers(history: MatchHistoryEntry[]) {
	const batterMap = new Map<string, Player>();
	const bowlerMap = new Map<string, Player>();

	history.forEach((inn) => {
		inn.batting.forEach((p) => {
			if (p.batStats.balls === 0 && !p.batStats.out) return;
			const existing = batterMap.get(p.name);
			if (existing) {
				existing.batStats.runs += p.batStats.runs;
				existing.batStats.balls += p.batStats.balls;
				existing.batStats.fours += p.batStats.fours;
				existing.batStats.sixes += p.batStats.sixes;
				existing.batStats.out = existing.batStats.out || p.batStats.out;
			} else {
				batterMap.set(p.name, {
					...p,
					batStats: { ...p.batStats },
					bowlStats: { ...p.bowlStats },
				});
			}
		});
		inn.bowling.forEach((p) => {
			if (p.bowlStats.balls === 0 && p.bowlStats.runsConceded === 0) return;
			const existing = bowlerMap.get(p.name);
			if (existing) {
				existing.bowlStats.runsConceded += p.bowlStats.runsConceded;
				existing.bowlStats.wicketsTaken += p.bowlStats.wicketsTaken;
				existing.bowlStats.maidens += p.bowlStats.maidens;
				existing.bowlStats.balls += p.bowlStats.balls;
			} else {
				bowlerMap.set(p.name, {
					...p,
					batStats: { ...p.batStats },
					bowlStats: { ...p.bowlStats },
				});
			}
		});
	});

	return {
		batters: [...batterMap.values()],
		bowlers: [...bowlerMap.values()],
	};
}

function getMatchDescription(
	{ batters, bowlers }: ReturnType<typeof aggregatePerformers>,
	t1: string,
	t2: string,
	format: string,
) {
	const totalMaidens = bowlers.reduce(
		(sum, p) => sum + (p.bowlStats.maidens || 0),
		0,
	);

	interface Performer {
		name: string;
		stat: string;
		type: "bat" | "bowl";
	}
	let topPerformer: Performer | null = null;
	let maxImpact = -1;

	batters.forEach((p) => {
		const batImpact = p.batStats.runs + p.batStats.fours + p.batStats.sixes * 2;
		if (batImpact > maxImpact) {
			maxImpact = batImpact;
			topPerformer = {
				name: p.name,
				stat: `${p.batStats.runs}(${p.batStats.balls})`,
				type: "bat",
			};
		}
	});

	bowlers.forEach((p) => {
		const bowlImpact =
			p.bowlStats.wicketsTaken * 25 +
			p.bowlStats.maidens * 6 -
			p.bowlStats.runsConceded * 0.4;
		if (bowlImpact > maxImpact) {
			maxImpact = bowlImpact;
			let statStr = `${p.bowlStats.wicketsTaken}/${p.bowlStats.runsConceded}`;
			if (p.bowlStats.maidens > 0) statStr += ` (${p.bowlStats.maidens}m)`;
			topPerformer = { name: p.name, stat: statStr, type: "bowl" };
		}
	});

	let description = `A thrilling ${format} encounter between ${t1} and ${t2}. `;
	if (totalMaidens > 0)
		description += `Defensive pressure was key with ${totalMaidens} maiden over${totalMaidens > 1 ? "s" : ""} bowled. `;
	if (topPerformer) {
		const p = topPerformer as Performer;
		description += `${p.name}'s ${p.stat} was the standout performance of the match.`;
	}
	return description;
}

function getTopPerformers(performers: ReturnType<typeof aggregatePerformers>) {
	const allBatters = [...performers.batters];
	const allBowlers = [...performers.bowlers];

	// Sort Batters: Most Runs, then Fewest Balls
	allBatters.sort(
		(a, b) =>
			b.batStats.runs - a.batStats.runs || a.batStats.balls - b.batStats.balls,
	);

	// Sort Bowlers: Most Wickets, then Fewest Runs
	allBowlers.sort(
		(a, b) =>
			b.bowlStats.wicketsTaken - a.bowlStats.wicketsTaken ||
			a.bowlStats.runsConceded - b.bowlStats.runsConceded,
	);

	return { batters: allBatters, bowlers: allBowlers };
}
