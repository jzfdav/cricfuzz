import { batch, effect } from "@preact/signals";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { type Session, saveSeries } from "../data/saves";
import {
	bilateral,
	leaders,
	type MatchResult,
	seriesSummary,
} from "../engine/Competition";
import { GameState } from "../engine/GameState";
import { liveSnapshot } from "../engine/LiveMatch";
import {
	recordSeriesResult,
	type Series,
	semifinalWinner,
	standings,
	triSeries,
	worldCup,
} from "../engine/Tournament";
import { venueName } from "../engine/Venue";
import { engine, MatchScreen } from "../MatchScreen";
import type { TeamData } from "../types";
import { getTeamFlag } from "../utils";

export default function SeriesScreen({
	session,
	onExit,
}: {
	session: Session;
	onExit: () => void;
}) {
	const { teams, setup } = session;
	const cup = setup.mode === "cup";
	const [series, setSeries] = useState<Series>(
		() =>
			session.initial ??
			(setup.mode === "cup"
				? worldCup(
						teams.map((t) => t.name),
						GameState.format.value,
						GameState.venue.value,
					)
				: setup.mode === "tri"
					? triSeries(
							teams.map((t) => t.name),
							GameState.format.value,
							GameState.venue.value,
							setup.rounds,
						)
					: bilateral(
							[teams[0].name, teams[1].name],
							GameState.format.value,
							GameState.venue.value,
							setup.length,
						)),
	);
	const league = series.fixtures.filter((f) => f.stage === "league");
	const length =
		series.kind === "bilateral"
			? series.fixtures.length
			: league.length + (cup ? 3 : 1);
	const [selectedRound, setSelectedRound] = useState(0);
	const semis = series.fixtures.filter((f) => f.stage === "semifinal");
	const remaining = length - series.fixtures.filter((f) => f.result).length;
	const [live, setLive] = useState(!!session.liveMatch);
	const [saveState, setSaveState] = useState<"saving" | "saved" | "failed">(
		"saving",
	);
	const exiting = useRef(false);
	const latest = useRef(0);
	const savedSeries = useRef(session.initial);
	const [leaving, setLeaving] = useState(false);
	const [archive, setArchive] = useState<MatchResult>();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);
	const next = series.fixtures.find((f) => !f.result);
	const { format, venue } = series.fixtures[0];

	useLayoutEffect(() => {
		function persist(active: boolean) {
			const revision = ++latest.current;
			if (!active) setSaveState("saving");
			void saveSeries(
				session,
				series,
				length,
				active ? liveSnapshot(engine) : undefined,
				active && savedSeries.current === series,
			).then(
				() => {
					savedSeries.current = series;
					if (revision === latest.current) setSaveState("saved");
				},
				() => {
					if (revision === latest.current) setSaveState("failed");
				},
			);
		}
		if (!live || engine.match.result) {
			persist(false);
			return;
		}
		if (!next) return;
		// The delivery batch updates the timeline once, including on illegal balls.
		return effect(() => {
			void GameState.timeline.value;
			if (exiting.current) return;
			const result = engine.match.result;
			if (result) setSeries(recordSeriesResult(series, next, result));
			else persist(true);
		});
	}, [session, series, length, live, next]);

	async function leave() {
		if (leaving) return;
		setLeaving(true);
		if (live) engine.stopMatch();
		try {
			await saveSeries(
				session,
				series,
				length,
				live ? liveSnapshot(engine) : undefined,
			);
		} catch {
			setSaveState("failed");
			if (!confirm("Saving failed. Leave and lose unsaved progress?")) {
				setLeaving(false);
				return;
			}
		}
		exiting.current = true;
		batch(() => engine.resetToConfig());
		onExit();
	}
	const semiNumber =
		next && next.stage === "semifinal" ? semis.indexOf(next) + 1 : 0;
	const round = selectedRound || next?.round || league.at(-1)?.round;
	const rounds = league.at(-1)?.round ?? 0;
	const fixtures = cup
		? league.filter((f) => f.round === round)
		: series.fixtures;
	async function simulate(scope: "match" | "all" | "league") {
		setBusy(true);
		setError(false);
		let current = series;
		try {
			let fixture = next;
			while (fixture) {
				await new Promise((resolve) => setTimeout(resolve, 20));
				engine.prepareFixture(fixture, teams);
				current = recordSeriesResult(current, fixture, engine.finishMatch());
				setSeries(current);
				if (scope === "match") break;
				fixture = current.fixtures.find((f) => !f.result);
				if (scope === "league" && fixture?.stage !== "league") break;
			}
		} catch {
			setError(true);
		} finally {
			setBusy(false);
		}
	}

	if (archive)
		return (
			<MatchScreen archive={archive} onBack={() => setArchive(undefined)} />
		);
	if (live)
		return (
			<MatchScreen
				onSaveExit={leave}
				saveFailed={saveState === "failed"}
				label={
					!next || engine.match.result
						? "Match finished"
						: semiNumber
							? `${format} · Semifinal ${semiNumber}`
							: next.stage === "final"
								? `${format} · Final`
								: `${format} · Match ${next.number} of ${length}`
				}
				onBack={() => setLive(false)}
			/>
		);

	const summary = series.kind === "bilateral" ? seriesSummary(series) : null;
	const final = series.fixtures.find((f) => f.stage === "final");
	const outcome = final?.result?.outcome;
	const status =
		summary?.status ??
		(outcome
			? typeof outcome === "string"
				? "Final tied · Shared title"
				: `${outcome.winner} won the ${cup ? "World Cup" : "tri-series"}`
			: final
				? "Final"
				: semiNumber
					? `Semifinal ${semiNumber}`
					: cup
						? `League · Round ${next?.round} of ${rounds}`
						: "Round-robin");
	const stats = leaders(series);
	return (
		<main className="max-w-xl mx-auto px-5 py-8 space-y-5">
			<header className="flex items-center justify-between">
				<span className="italic font-black text-xl">CRICFUZZ</span>
				<button
					type="button"
					disabled={busy || leaving}
					className="text-sm text-gray-400 hover:text-white"
					onClick={leave}
				>
					{leaving ? "Saving…" : remaining ? "Save & exit" : "New simulation"}
				</button>
			</header>
			{saveState === "failed" ? (
				<p role="alert" className="text-xs text-red-400">
					Autosave failed. Check browser storage before leaving.
				</p>
			) : (
				<p className="text-xs text-gray-400 text-right">
					{saveState === "saved" ? "Saved on this browser" : "Saving…"}
				</p>
			)}
			<section className="text-center rounded-2xl bg-[#161B22] border border-gray-800 p-5">
				<p className="text-xs uppercase tracking-widest text-amber-500 font-bold">
					{format} ·{" "}
					{cup ? "World Cup" : summary ? "Bilateral series" : "Tri-series"}
				</p>
				{summary && (
					<div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 my-5 font-bold">
						<Team team={teams[0]} />
						<strong className="text-4xl font-black tabular-nums">
							{summary.a}–{summary.b}
						</strong>
						<Team team={teams[1]} />
					</div>
				)}
				<h1 aria-live="polite" className="font-black text-xl">
					{status}
				</h1>
				{!summary && (
					<p className="text-amber-500 text-sm font-bold mt-2">
						{final
							? final.teams.join(" vs ")
							: next && `Next · ${next.teams.join(" vs ")}`}
					</p>
				)}
				<p className="mt-2 text-xs text-gray-400">
					{length - remaining} of {length} played · {venueName(venue)}
					{summary && summary.ties > 0 && ` · Tied ${summary.ties}`}
					{summary && summary.draws > 0 && ` · Drawn ${summary.draws}`}
				</p>
			</section>

			{error && <p role="alert">Simulation stopped. Retry the next match.</p>}
			{next && (
				<fieldset
					disabled={busy || leaving}
					className="grid grid-cols-2 gap-3 font-bold text-sm"
				>
					<button
						type="button"
						className="col-span-2 bg-amber-500 rounded-xl text-black p-4"
						onClick={() => {
							engine.prepareFixture(next, teams);
							setLive(true);
							engine.startMatch(null, null);
						}}
					>
						{busy
							? "Simulating…"
							: semiNumber
								? `Watch semifinal ${semiNumber} live`
								: next.stage === "final"
									? "Watch final live"
									: `Watch match ${next.number} live`}
					</button>
					<button
						type="button"
						className={`rounded-xl bg-gray-800 py-3 ${remaining === 1 ? "col-span-2" : ""}`}
						onClick={() => simulate("match")}
					>
						{semiNumber
							? "Simulate semifinal"
							: next.stage === "final"
								? "Simulate final"
								: "Simulate match"}
					</button>
					{remaining > 1 && (
						<button
							type="button"
							className="rounded-xl bg-gray-800 py-3"
							onClick={() => simulate("all")}
						>
							Simulate all remaining
						</button>
					)}
					{cup && next.stage === "league" && (
						<button
							type="button"
							className="col-span-2 rounded-xl border border-gray-700 text-amber-500 py-3"
							onClick={() => simulate("league")}
						>
							Simulate league
						</button>
					)}
				</fieldset>
			)}
			{cup && (
				<section className="rounded-2xl border border-gray-800 bg-[#161B22] p-4">
					<h2 className="font-bold mb-2">Knockouts</h2>
					{["1st vs 4th", "2nd vs 3rd", "Semifinal winners"].map(
						(placeholder, i) => {
							const f = i === 2 ? final : semis[i];
							const advancing =
								f?.stage === "semifinal" && f.result
									? semifinalWinner(f)
									: null;
							return (
								<div
									key={placeholder}
									className="border-t border-gray-800 py-3 text-sm"
								>
									<div className="text-xs text-gray-400 mb-1">
										{i === 2 ? "Final" : `Semifinal ${i + 1}`}
									</div>
									<div className="font-bold">
										{f?.teams.join(" vs ") ?? placeholder}
									</div>
									{f?.result && (
										<button
											type="button"
											disabled={busy || leaving}
											className="text-left text-xs text-amber-500 mt-1"
											onClick={() => setArchive(f.result)}
										>
											{f.result.message} {advancing && `· ${advancing} advance`}{" "}
											· View scorecard →
										</button>
									)}
								</div>
							);
						},
					)}
				</section>
			)}
			{!summary && <PointsTable series={series} />}
			<section>
				<div className="flex justify-between items-center mb-2">
					<h2 className="font-bold">{cup ? "League fixtures" : "Fixtures"}</h2>
					{cup && (
						<select
							className="text-sm bg-gray-800 rounded-lg px-3 py-2"
							aria-label="League round"
							value={selectedRound}
							onChange={(e) => setSelectedRound(Number(e.currentTarget.value))}
						>
							<option value={0}>Latest · Round {next?.round ?? rounds}</option>
							{Array.from({ length: rounds }, (_, i) => (
								<option key={i + 1} value={i + 1}>
									Round {i + 1}
								</option>
							))}
						</select>
					)}
				</div>
				<ol className="divide-y divide-gray-800">
					{fixtures.map(({ number, result, stage, teams: pair }) => (
						<li key={number} className="flex gap-3 py-4 items-center text-sm">
							<span className="text-gray-500 font-mono">
								{stage === "final" ? "Final" : String(number).padStart(2, "0")}
							</span>
							{result ? (
								<button
									type="button"
									disabled={busy || leaving}
									className="text-left flex-1"
									onClick={() => setArchive(result)}
								>
									<span className="font-bold">{result.message}</span>
									<span className="block text-xs text-gray-400 my-1">
										{result.history
											.map(
												(h) =>
													h.team +
													" " +
													h.score +
													(h.wickets < 10 ? `/${h.wickets}` : ""),
											)
											.join(" · ")}
									</span>
									<span className="text-amber-500 text-xs">
										View scorecard →
									</span>
								</button>
							) : (
								<span
									className={
										number === next?.number ? "text-amber-500" : "text-gray-500"
									}
								>
									{stage && pair.join(" vs ")}
									{stage
										? number === next?.number
											? " · Up next"
											: ""
										: number === next?.number
											? "Up next"
											: "Scheduled"}
								</span>
							)}
						</li>
					))}
					{series.kind === "tri" && !final && (
						<li className="text-sm text-gray-400 py-4">Final · 1st vs 2nd</li>
					)}
				</ol>
			</section>
			{remaining < length && (
				<section className="grid sm:grid-cols-2 gap-3">
					{(["runs", "wickets"] as const).map((key) => (
						<div key={key} className="rounded-xl bg-[#161B22] p-4">
							<h2 className="font-bold mb-3">Most {key}</h2>
							{stats[key].map(([name, value]) => (
								<div
									key={name}
									className="flex justify-between gap-3 text-xs py-1"
								>
									<span>{name}</span>
									<strong className="text-amber-500">{value}</strong>
								</div>
							))}
						</div>
					))}
				</section>
			)}
		</main>
	);
}
function Team({ team }: { team: TeamData }) {
	return (
		<div className="text-sm">
			<span className="block text-3xl">{getTeamFlag(team.id)}</span>
			{team.name}
		</div>
	);
}

function PointsTable({ series }: { series: Series }) {
	const cup = series.kind === "cup";
	const qualified = series.fixtures.some(
		(f) => f.stage === "semifinal" || f.stage === "final",
	);
	return (
		<section className="rounded-2xl border border-gray-800 bg-[#161B22] px-3 py-4">
			<table className="w-full text-right text-xs sm:text-sm tabular-nums">
				<caption className="text-left font-bold text-base mb-3">
					Points table
				</caption>
				<thead className="text-gray-400">
					<tr>
						<th className="text-left">Team</th>
						{["P", "W", "L", "T", "Pts", "NRR"].map((label) => (
							<th key={label} className="pl-1">
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{standings(series).map((row, index) => (
						<tr key={row.team} className="border-b border-gray-800">
							<th scope="row" className="text-left py-3">
								{cup && (
									<span className="text-gray-500 inline-block w-5">
										{index + 1}
									</span>
								)}
								{row.team}
								{qualified && index < (cup ? 4 : 2) && (
									<span className="ml-1 text-emerald-400" title="Qualified">
										Q
									</span>
								)}
							</th>
							<td>{row.played}</td>
							<td>{row.wins}</td>
							<td>{row.losses}</td>
							<td>{row.ties}</td>
							<td className="font-bold text-amber-500">{row.points}</td>
							<td className="font-mono">
								{row.nrr > 0 ? "+" : ""}
								{row.nrr.toFixed(3)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
			<p className="text-xs text-gray-400 mt-3">
				Top {cup ? "four" : "two"} advance · Win 2 pts · Tie 1 pt
			</p>
			<details className="text-xs text-gray-400 mt-2">
				<summary className="cursor-pointer">Ranking and final rules</summary>
				<p className="mt-2">
					Teams rank by points, then net run rate, wins and original selection
					order. Net run rate is runs per over scored minus runs per over
					conceded across league matches. All-out innings count for the full
					overs.{" "}
					{cup && "The higher league seed advances from a tied semifinal. "}A
					tied final shares the title.
				</p>
			</details>
		</section>
	);
}
