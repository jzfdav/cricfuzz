import type { ComponentChildren } from "preact";
import { useEffect } from "preact/hooks";
import { GameState } from "../engine/GameState";
import "../styles/effects.css";

export function EffectsOverlay() {
	const event = GameState.lastEvent.value;
	useEffect(() => {
		if (!event) return;
		const timer = setTimeout(() => {
			if (GameState.lastEvent.value === event) GameState.lastEvent.value = null;
		}, 400);
		return () => clearTimeout(timer);
	}, [event]);
	if (!GameState.immersiveEffects.value || !event?.type) return null;
	return (
		<div
			key={event.timestamp}
			aria-hidden="true"
			className={`event-glow event-${event.type} fixed inset-0 pointer-events-none z-[100]`}
		/>
	);
}

export function ShakeWrapper({ children }: { children: ComponentChildren }) {
	const type =
		GameState.immersiveEffects.value && GameState.speed.value <= 70
			? GameState.lastEvent.value?.type
			: undefined;
	const shake = type === "wicket" || type === "six";

	return (
		<div className="overflow-clip">
			<div className={shake ? "animate-shake h-full w-full" : "h-full w-full"}>
				{children}
			</div>
		</div>
	);
}
