export interface TeamMeta {
	id: string;
	name: string;
	flag: string;
}

export const TEAMS: readonly TeamMeta[] = [
	{ id: "ind", name: "India", flag: "🇮🇳" },
	{ id: "aus", name: "Australia", flag: "🇦🇺" },
	{ id: "eng", name: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
	{ id: "afg", name: "Afghanistan", flag: "🇦🇫" },
	{ id: "ban", name: "Bangladesh", flag: "🇧🇩" },
	{ id: "ire", name: "Ireland", flag: "🇮🇪" },
	{ id: "nz", name: "New Zealand", flag: "🇳🇿" },
	{ id: "sl", name: "Sri Lanka", flag: "🇱🇰" },
	{ id: "wi", name: "West Indies", flag: "🌴" },
	{ id: "zim", name: "Zimbabwe", flag: "🇿🇼" },
];
