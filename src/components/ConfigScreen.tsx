import { useEffect, useState } from "preact/hooks";
import { prefetchTeams } from "../data/loadTeams";
import type { Setup } from "../data/saves";
import { deleteSave, listSaves, type SaveInfo } from "../data/saves";
import { TEAMS } from "../data/teams";
import { seriesLengths } from "../engine/Competition";
import { type FormatType, GameState } from "../engine/GameState";
import { venueFor, venueName } from "../engine/Venue";
import { getTeamFlag } from "../utils";

const buildDate = document.querySelector<HTMLMetaElement>(
	'meta[name="build-date"]',
)?.content;

const cupIds = TEAMS.map((t) => t.id);
const slots = ["first", "second", "third"];
interface ConfigScreenProps {
	onResume: (id: string) => Promise<void>;
	onStart: (ids: string[], setup: Setup) => Promise<void>;
	onPrepare?: () => void;
}

export function ConfigScreen({
	onStart,
	onPrepare,
	onResume,
}: ConfigScreenProps) {
	const [ids, setIds] = useState(["ind", "aus", "eng"]);
	const [mode, setMode] = useState<Setup["mode"]>("quick");
	const cup = mode === "cup";
	const tri = mode === "tri";
	const [rounds, setRounds] = useState<1 | 2>(1);
	const participants = cup ? cupIds : ids.slice(0, tri ? 3 : 2);
	const [format, setFormat] = useState<FormatType>("T20");
	const [host, setHost] = useState("neutral");
	const [length, setLength] = useState(3);
	const [saves, setSaves] = useState<SaveInfo[]>([]);
	useEffect(() => {
		listSaves()
			.then(setSaves)
			.catch(() =>
				setError("Browser storage unavailable. Progress may not be saved."),
			);
	}, []);
	async function openSave(id: string) {
		setLoading(true);
		setError(null);
		try {
			await onResume(id);
		} catch {
			setError(
				"Could not open this save. Your saved competitions have not been changed.",
			);
		} finally {
			setLoading(false);
		}
	}
	async function removeSave(save: SaveInfo) {
		if (!confirm(`Delete ${save.title} and its scorecards from this browser?`))
			return;
		try {
			await deleteSave(save.id);
			setSaves((items) => items.filter((s) => s.id !== save.id));
		} catch {
			setError("Could not delete this save.");
		}
	}
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const frame = requestAnimationFrame(() =>
			prefetchTeams(...(cup ? cupIds : ids.slice(0, tri ? 3 : 2))),
		);
		return () => cancelAnimationFrame(frame);
	}, [ids, tri, cup]);

	const handleStart = async () => {
		setLoading(true);
		setError(null);
		try {
			GameState.format.value = format;
			GameState.venue.value =
				host === "neutral"
					? "neutral"
					: venueFor(cup ? host : ids[slots.indexOf(host)]);
			await onStart(
				participants,
				mode === "quick" || mode === "cup"
					? { mode }
					: mode === "bilateral"
						? { mode, length }
						: { mode, rounds },
			);
		} catch (e: unknown) {
			setError(
				`Failed to load teams: ${(e as Error).message || "Please try again."}`,
			);
		} finally {
			setLoading(false);
		}
	};

	function selectTeam(index: number, id: string) {
		const next = [...ids];
		const existing = ids.indexOf(id);
		if (existing !== -1) next[existing] = ids[index];
		next[index] = id;
		setIds(next);
	}
	function randomizeTeams() {
		const pool = TEAMS.map((t) => t.id);
		setIds(
			ids.map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]),
		);
	}
	return (
		<div className="min-h-screen flex flex-col items-center justify-center p-6 space-y-8 animate-fade-in">
			<div className="text-center">
				<h2 className="text-xs uppercase tracking-[0.3em] text-amber-500 font-bold mb-2">
					Vibe Coded Simulation
				</h2>
				<h1 className="text-5xl font-black italic text-white">CRICFUZZ</h1>
			</div>

			<div
				className="w-full max-w-md space-y-4"
				onPointerDown={onPrepare}
				onChange={onPrepare}
			>
				{saves.length > 0 && (
					<section className="rounded-2xl bg-[#161B22] p-4 border border-gray-800">
						<h2 className="font-bold">Saved competitions</h2>
						<p className="text-xs text-gray-400 mt-1">
							On this browser · Live matches resume paused
						</p>
						<ul className="max-h-60 overflow-y-auto divide-y divide-gray-800 mt-2">
							{saves.map((save) => (
								<li key={save.id} className="flex items-center gap-3 py-3">
									<button
										disabled={loading}
										type="button"
										className="flex-1 text-left text-sm"
										onClick={() => openSave(save.id)}
									>
										<strong className="text-amber-500">
											{save.complete ? "Review" : "Resume"} · {save.title}
										</strong>
										<span className="block text-xs mt-1">{save.detail}</span>
										<span className="block text-xs text-gray-400 mt-1">
											{new Date(save.updated).toLocaleString()}
										</span>
									</button>
									<button
										type="button"
										disabled={loading}
										className="text-xs text-gray-400 hover:text-red-400 py-3"
										aria-label={`Delete ${save.title}`}
										onClick={() => removeSave(save)}
									>
										Delete
									</button>
								</li>
							))}
						</ul>
					</section>
				)}
				<div className="grid grid-cols-2 gap-1 rounded-xl bg-[#161B22] p-1 border border-gray-800">
					{(["quick", "bilateral", "tri", "cup"] as const).map((option, i) => (
						<button
							type="button"
							key={option}
							aria-pressed={option === mode}
							className="flex-1 py-3 text-sm rounded-lg font-bold text-gray-400 aria-pressed:bg-gray-800 aria-pressed:text-amber-500"
							onClick={() => {
								setMode(option);
								if ((option === "tri" || option === "cup") && format === "TEST")
									setFormat("T20");
								if (
									(option === "cup") !== cup ||
									(option !== "tri" && host === "third")
								)
									setHost("neutral");
							}}
						>
							{
								["Quick match", "Bilateral series", "Tri-series", "World Cup"][
									i
								]
							}
						</button>
					))}
				</div>
				{mode === "bilateral" && (
					<div className="flex items-center gap-2 text-sm font-bold">
						<span className="flex-1 text-gray-400">Matches</span>
						{seriesLengths.map((n) => (
							<button
								type="button"
								aria-pressed={length === n}
								key={n}
								onClick={() => setLength(n)}
								className="w-10 h-10 rounded-lg bg-gray-800 aria-pressed:bg-amber-500 aria-pressed:text-black"
							>
								{n}
							</button>
						))}
					</div>
				)}
				{tri && (
					<div className="space-y-2">
						<div className="flex gap-2">
							{([1, 2] as const).map((n) => (
								<button
									type="button"
									key={n}
									aria-pressed={rounds === n}
									className="flex-1 py-3 rounded-xl bg-gray-800 text-xs font-bold aria-pressed:text-amber-500 aria-pressed:ring-1 ring-amber-500"
									onClick={() => setRounds(n)}
								>
									{n === 1 ? "Single" : "Double"} round-robin
								</button>
							))}
						</div>
						<p className="text-center text-xs text-gray-400">
							{rounds * 3} league matches · Top two play the final
						</p>
					</div>
				)}
				{/* Team Selection */}
				<div className="bg-[#161B22] p-6 rounded-2xl border border-gray-800 space-y-4">
					{cup ? (
						<section>
							<h2 className="font-bold text-sm">
								{TEAMS.length} teams · {(TEAMS.length * (TEAMS.length - 1)) / 2}{" "}
								league matches
							</h2>
							<p className="text-xs text-gray-400 mt-1">
								Each team plays every other team once. The top four advance to
								the semifinals.
							</p>
							<ul className="grid grid-cols-2 gap-2 mt-4 text-xs">
								{TEAMS.map((team) => (
									<li key={team.id}>
										{team.flag} {team.name}
									</li>
								))}
							</ul>
						</section>
					) : (
						<>
							<div className="flex justify-between items-center text-[10px] text-gray-500 uppercase font-bold">
								<span>
									{tri
										? "Teams"
										: host === "neutral"
											? "Team 1"
											: host === "first"
												? "Home team"
												: "Away team"}
								</span>
								<button
									type="button"
									onClick={randomizeTeams}
									className="bg-gray-800 hover:bg-gray-700 text-amber-500 p-1 rounded-sm transition-colors"
									title="Randomize Teams"
								>
									🎲 Randomize
								</button>
								{!tri && (
									<span>
										{host === "neutral"
											? "Team 2"
											: host === "second"
												? "Home team"
												: "Away team"}
									</span>
								)}
							</div>
							<div className={tri ? "space-y-3" : "flex items-center gap-2"}>
								{participants.map((id, i) => (
									<div
										key={slots[i]}
										className="flex items-center gap-2 min-w-0 flex-1"
									>
										{tri ? (
											<span className="font-bold text-gray-500">{i + 1}</span>
										) : (
											i === 1 && (
												<span className="font-black text-gray-600 text-sm">
													VS
												</span>
											)
										)}
										<TeamSelect
											label={`Team ${i + 1}`}
											value={id}
											onChange={(v) => selectTeam(i, v)}
											teams={TEAMS}
											alignRight={!tri && i === 1}
										/>
									</div>
								))}
							</div>
						</>
					)}
					<div className="border-t border-gray-800 pt-3 flex items-center gap-3">
						<label
							className="text-[10px] uppercase text-gray-400 font-bold"
							htmlFor="venue-select"
						>
							Venue
						</label>
						<select
							id="venue-select"
							className="min-w-0 flex-1 text-sm font-bold text-amber-500 bg-[#161B22] text-right"
							value={host}
							onChange={(e) => setHost(e.currentTarget.value)}
						>
							<option value="neutral">Neutral venue</option>
							{participants.map((id, i) => (
								<option key={id} value={cup ? id : slots[i]}>
									{venueName(venueFor(id))} ·{" "}
									{TEAMS.find((t) => t.id === id)?.name} home
								</option>
							))}
						</select>
					</div>
				</div>

				{/* Format and Speed */}
				<div className="grid grid-cols-2 gap-4">
					<div className="p-4 bg-[#161B22] rounded-2xl border border-gray-800">
						<label
							htmlFor="format-select"
							className="text-[10px] text-gray-500 uppercase block mb-2"
						>
							Format
						</label>
						<select
							id="format-select"
							value={format}
							onChange={(e) =>
								setFormat((e.target as HTMLSelectElement).value as FormatType)
							}
							className="w-full bg-transparent text-amber-500 font-bold outline-hidden text-xl"
						>
							<option value="T20">T20</option>
							<option value="ODI">ODI</option>
							{!tri && !cup && <option value="TEST">Test Match</option>}
						</select>
					</div>
					<div className="p-4 bg-[#161B22] rounded-2xl border border-gray-800">
						<label
							htmlFor="speed-range"
							className="text-[10px] text-gray-500 uppercase block mb-2 flex justify-between"
						>
							<span>Sim Speed</span>
							<span className="text-amber-500">{GameState.speed.value}x</span>
						</label>
						<input
							id="speed-range"
							type="range"
							min="1"
							max="100"
							value={GameState.speed.value}
							onInput={(e) => {
								onPrepare?.();
								GameState.speed.value = e.currentTarget.valueAsNumber;
							}}
							className="w-full accent-amber-500"
						/>
					</div>
				</div>

				{error && (
					<div
						role="alert"
						className="bg-red-900/20 border border-red-500/40 text-red-400 text-xs font-medium rounded-xl p-3 text-center"
					>
						{error}
					</div>
				)}

				<button
					type="button"
					onClick={handleStart}
					onPointerEnter={onPrepare}
					onFocus={onPrepare}
					disabled={loading}
					className="w-full bg-amber-500 text-black py-5 rounded-2xl font-black uppercase tracking-widest text-xl shadow-lg active:scale-95 transition-transform disabled:opacity-50"
				>
					{loading
						? "Loading..."
						: cup
							? "Start World Cup"
							: tri
								? "Start Tri-series"
								: mode === "bilateral"
									? "Start Series"
									: "Start Match"}
				</button>
			</div>

			{/* Footer: Version & Social */}
			<div className="w-full max-w-md flex justify-between items-center px-2 opacity-50 select-none pt-8">
				<a
					href="https://github.com/jzfdav"
					target="_blank"
					rel="noopener noreferrer"
					className="text-[9px] text-amber-500/80 font-mono hover:text-amber-400 hover:underline transition-colors flex items-center gap-1"
				>
					<span>made by jzfdav</span>
				</a>
				<div className="text-[8px] text-gray-600 font-mono">
					{buildDate && `Build: ${new Date(buildDate).toLocaleString()}`}
				</div>
			</div>
		</div>
	);
}

interface TeamSelectProps {
	value: string;
	onChange: (val: string) => void;
	teams: readonly { id: string; name: string }[];
	label: string;
	alignRight?: boolean;
}

function TeamSelect({
	value,
	onChange,
	teams,
	alignRight,
	label,
}: TeamSelectProps) {
	return (
		<select
			value={value}
			aria-label={label}
			onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
			className={`w-full bg-transparent text-lg sm:text-2xl font-black text-amber-500 outline-hidden truncate ${alignRight ? "text-right" : "text-left"}`}
		>
			{teams.map((t) => (
				<option key={t.id} value={t.id}>
					{getTeamFlag(t.id)} {t.name}
				</option>
			))}
		</select>
	);
}
