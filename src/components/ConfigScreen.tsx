import { useEffect, useState } from "preact/hooks";
import { prefetchTeams } from "../data/loadTeams";
import { TEAMS } from "../data/teams";
import { type FormatType, GameState } from "../engine/GameState";
import { venueFor, venueName } from "../engine/Venue";
import { getTeamFlag } from "../utils";

const buildDate = document.querySelector<HTMLMetaElement>(
	'meta[name="build-date"]',
)?.content;

interface ConfigScreenProps {
	onStart: (t1: string, t2: string) => Promise<void>;
	onPrepare?: () => void;
}

export function ConfigScreen({ onStart, onPrepare }: ConfigScreenProps) {
	const [t1, setT1] = useState("ind");
	const [t2, setT2] = useState("aus");
	const [format, setFormat] = useState<FormatType>("T20");
	const [host, setHost] = useState("neutral");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const frame = requestAnimationFrame(() => prefetchTeams(t1, t2));
		return () => cancelAnimationFrame(frame);
	}, [t1, t2]);

	const handleStart = async () => {
		setLoading(true);
		setError(null);
		try {
			GameState.format.value = format;
			GameState.venue.value =
				host === "neutral" ? "neutral" : venueFor(host === "first" ? t1 : t2);
			await onStart(t1, t2);
		} catch (e: unknown) {
			setError(
				`Failed to load teams: ${(e as Error).message || "Please try again."}`,
			);
		} finally {
			setLoading(false);
		}
	};

	const preventSame = (val: string, isT1: boolean) => {
		if (isT1) {
			setT1(val);
			if (val === t2) setT2(val === "ind" ? "aus" : "ind");
		} else {
			setT2(val);
			if (val === t1) setT1(val === "ind" ? "aus" : "ind");
		}
	};

	const randomizeTeams = () => {
		const idx1 = Math.floor(Math.random() * TEAMS.length);
		let idx2 = Math.floor(Math.random() * TEAMS.length);
		while (idx2 === idx1) idx2 = Math.floor(Math.random() * TEAMS.length);
		setT1(TEAMS[idx1].id);
		setT2(TEAMS[idx2].id);
	};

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
				{/* Team Selection */}
				<div className="bg-[#161B22] p-6 rounded-2xl border border-gray-800 space-y-4">
					<div className="flex justify-between items-center text-[10px] text-gray-500 uppercase font-bold">
						<span>
							{host === "neutral"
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
						<span>
							{host === "neutral"
								? "Team 2"
								: host === "second"
									? "Home team"
									: "Away team"}
						</span>
					</div>
					<div className="flex items-center gap-2">
						<TeamSelect
							value={t1}
							onChange={(v) => preventSame(v, true)}
							teams={TEAMS}
						/>
						<span className="font-black text-gray-600 text-sm">VS</span>
						<TeamSelect
							value={t2}
							onChange={(v) => preventSame(v, false)}
							teams={TEAMS}
							alignRight
						/>
					</div>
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
							{[t1, t2].map((id, i) => (
								<option key={id} value={i === 0 ? "first" : "second"}>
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
							<option value="TEST">Test Match</option>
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
					{loading ? "Loading..." : "Start Match"}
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
	alignRight?: boolean;
}

function TeamSelect({ value, onChange, teams, alignRight }: TeamSelectProps) {
	return (
		<select
			value={value}
			aria-label={alignRight ? "Team 2" : "Team 1"}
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
