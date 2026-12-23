import { useMemo } from "preact/hooks";

interface DataPoint {
	over: number;
	score: number;
	wickets: number;
}

interface ScaleOptions {
	data: DataPoint[];
	targetData?: DataPoint[] | null;
	totalOvers: number;
	width: number;
	height: number;
	padding: number;
}

export function overAxis(
	totalOvers: number,
	current: number,
	comparison: number | undefined,
	width: number,
) {
	// Tests share a match budget. Only limited-overs comparisons have a fixed innings length.
	const fixed = comparison !== undefined && totalOvers <= 50;
	const extent = Math.max(current, comparison ?? 0);
	const maxOvers = fixed
		? totalOvers
		: Math.min(totalOvers, Math.max(10, Math.ceil(extent / 10) * 10));
	const intervals = Math.max(1, Math.floor(width / 28));
	const step = Math.max(5, Math.ceil(maxOvers / intervals / 5) * 5);
	const ticks = Array.from(
		{ length: Math.floor(maxOvers / step) + 1 },
		(_, i) => i * step,
	);
	return { maxOvers, ticks };
}

export function useWormGraphScales({
	data,
	targetData,
	totalOvers,
	width,
	height,
	padding,
}: ScaleOptions) {
	const graphWidth = width - padding * 2;
	const graphHeight = height - padding * 2;

	const { maxOvers, ticks, maxScore } = useMemo(() => {
		const axis = overAxis(
			totalOvers,
			data.at(-1)?.over ?? 0,
			targetData?.at(-1)?.over,
			graphWidth,
		);
		const mScore = Math.max(
			data[data.length - 1]?.score || 0,
			targetData ? targetData[targetData.length - 1]?.score || 0 : 0,
			100,
		);

		return { ...axis, maxScore: mScore };
	}, [data, targetData, totalOvers, graphWidth]);

	const getX = (over: number) => padding + (over / maxOvers) * graphWidth;
	const getY = (score: number) =>
		height - padding - (score / maxScore) * graphHeight;

	const buildPath = (pts: DataPoint[]) => {
		if (!pts.length) return "";
		let d = `M ${getX(0)} ${getY(0)} `;
		pts.forEach((p) => {
			d += `L ${getX(p.over)} ${getY(p.score)} `;
		});
		return d;
	};

	const getWicketDots = (pts: DataPoint[]) => {
		return pts
			.filter((p, i) => i > 0 && p.wickets > pts[i - 1].wickets)
			.map((p) => ({
				cx: getX(p.over),
				cy: getY(p.score),
				over: p.over,
				score: p.score,
				wicketNo: p.wickets,
			}));
	};

	return {
		getX,
		getY,
		ticks,
		maxScore,
		mainLine: buildPath(data),
		targetLine: targetData ? buildPath(targetData) : "",
		mainWickets: getWicketDots(data),
		targetWickets: targetData ? getWicketDots(targetData) : [],
	};
}
