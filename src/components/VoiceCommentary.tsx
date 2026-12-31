import { Volume2, VolumeX } from "lucide-preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { GameState } from "../engine/GameState";
import type { CommentaryEntry } from "../types";

// Priority also decides which call survives when several events arrive together.
const calls = {
	wicket: { priority: 4, rate: 1.06, pitch: 1.08 },
	milestone: { priority: 3, rate: 0.98, pitch: 1.04 },
	six: { priority: 2, rate: 1.06, pitch: 1.1 },
	four: { priority: 1, rate: 1.03, pitch: 1.04 },
	maiden: { priority: 1, rate: 0.96, pitch: 0.98 },
};
type Highlight = CommentaryEntry & { type: keyof typeof calls };
function highlight(items: CommentaryEntry[]) {
	let best: Highlight | null = null;
	for (const item of items) {
		if (!Object.hasOwn(calls, item.type)) continue;
		const candidate = item as Highlight;
		if (!best || calls[candidate.type].priority > calls[best.type].priority)
			best = candidate;
	}
	return best;
}

function voiceScore(voice: SpeechSynthesisVoice) {
	const quality = /natural|neural|premium|enhanced/i.test(voice.name) ? 10 : 0;
	const region = ["en-gb", "en-au", "en-in", "en-za", "en-nz"].indexOf(
		voice.lang.toLowerCase().replace("_", "-"),
	);
	return quality + (region < 0 ? 0 : 5 - region);
}

function commentaryLine(item: Highlight, speech: SpeechSynthesis) {
	// Keep calls short enough to finish between highlights.
	let text = item.text
		.replace(/\bLBW\b/g, "L B W")
		.replace(/\b[A-Z]{3,}\b/g, (word) => word.toLowerCase())
		.replace(/\.\.\./g, ",")
		.replace(/! /g, ". ");
	text = text.charAt(0).toUpperCase() + text.slice(1);
	if (item.type === "four" && !/\bfour\b/i.test(text))
		text = `${text.split(/[.!?]/)[0]}, and that's four!`;
	if (item.type === "six" && !/\bsix\b/i.test(text))
		text = `${text.split(/[.!?]/)[0]}, and it's gone for six!`;
	const line = new SpeechSynthesisUtterance(text);
	const voice = speech
		.getVoices()
		.filter((v) => /^en([-_]|$)/i.test(v.lang))
		.sort((a, b) => voiceScore(b) - voiceScore(a))[0];
	if (voice) line.voice = voice;
	line.lang = voice?.lang ?? "en-GB";
	line.rate = calls[item.type].rate;
	line.pitch = calls[item.type].pitch;
	return line;
}

export function VoiceCommentary() {
	const speech = window.speechSynthesis;
	const supported =
		!!speech && typeof window.SpeechSynthesisUtterance === "function";
	const [enabled, setEnabled] = useState(false);
	const [failed, setFailed] = useState(false);
	const running = GameState.isRunning.value;
	const latest = enabled
		? GameState.commentary.value
		: GameState.commentary.peek();
	const completed = GameState.history.value.length;
	const previousCompleted = useRef(completed);
	const previous = useRef(latest[0]);
	const active = useRef<SpeechSynthesisUtterance | null>(null);
	const pending = useRef<Highlight | null>(null);

	function stop() {
		pending.current = null;
		if (active.current) {
			active.current = null;
			speech.cancel();
		}
	}
	function speak(item: Highlight) {
		if (active.current) {
			// Keep one recent highlight instead of queueing every delivery.
			pending.current = pending.current
				? highlight([item, pending.current])
				: item;
			return;
		}
		const line = commentaryLine(item, speech);
		active.current = line;
		line.onend = () => {
			if (active.current !== line) return;
			active.current = null;
			const next = pending.current;
			pending.current = null;
			if (next && GameState.isRunning.value) speak(next);
		};
		line.onerror = () => {
			if (active.current !== line) return;
			active.current = null;
			pending.current = null;
			setEnabled(false);
			setFailed(true);
		};
		speech.speak(line);
	}
	useLayoutEffect(() => stop, []);
	useLayoutEffect(() => {
		const index = latest.indexOf(previous.current);
		previous.current = latest[0];
		const inningsEnded = completed > previousCompleted.current;
		previousCompleted.current = completed;
		if (!enabled || (!running && !inningsEnded)) {
			stop();
			return;
		}
		if (index === 0 || !latest.length) return;
		const event = highlight(latest.slice(0, index < 0 ? 1 : index));
		if (inningsEnded) stop();
		if (event) speak(event);
	}, [latest, running, enabled, completed]);

	const label = !supported
		? "Voice unavailable"
		: failed
			? "Voice unavailable. Retry"
			: enabled
				? "Mute commentary"
				: "Speak wickets, boundaries, milestones and maidens";
	return (
		<button
			type="button"
			disabled={!supported}
			aria-label="Voice commentary"
			aria-pressed={enabled}
			title={label}
			onClick={() => {
				setFailed(false);
				previous.current = GameState.commentary.peek()[0];
				setEnabled(!enabled);
				if (enabled) stop();
				else if (running) {
					const event = highlight(GameState.commentary.peek().slice(0, 1));
					if (event) speak(event);
				}
			}}
			className={`p-2.5 rounded-xl border transition-colors disabled:opacity-40 ${enabled ? "bg-amber-500/20 border-amber-500/50 text-amber-500" : failed ? "border-red-500 text-red-400" : "bg-gray-800/50 border-gray-700 text-gray-400"}`}
		>
			{enabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
		</button>
	);
}
