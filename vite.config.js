import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Keep changing timestamps out of the hashed JavaScript bundles.
process.env.VITE_BUILD_DATE = new Date().toISOString();

const rosterVersions = Object.fromEntries(
	readdirSync("public/teams")
		.filter((file) => file.endsWith(".json"))
		.map((file) => [
			file.slice(0, -5),
			createHash("sha256")
				.update(readFileSync(`public/teams/${file}`))
				.digest("hex")
				.slice(0, 12),
		]),
);

export default defineConfig({
	plugins: [
		preact(),
		tailwindcss(),
		VitePWA({
			registerType: "autoUpdate",
			includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon.png"],
			workbox: {
				globPatterns: ["**/*.{html,js,css,woff2}"],
				runtimeCaching: [
					{
						urlPattern: /\/teams\/[a-z]+\.json\?v=[a-f0-9]+$/,
						handler: "CacheFirst",
						options: {
							cacheName: "cricfuzz-rosters",
							cacheableResponse: { statuses: [200] },
							expiration: { maxEntries: 24 },
						},
					},
				],
			},
			manifest: {
				name: "CricFuzz",
				short_name: "CricFuzz",
				description: "Premium Cricket Simulation Engine",
				theme_color: "#0B0E14",
				background_color: "#0B0E14",
				display: "standalone",
				icons: [
					{
						src: "pwa-192x192.png",
						sizes: "192x192",
						type: "image/png",
					},
					{
						src: "pwa-512x512.png",
						sizes: "512x512",
						type: "image/png",
					},
					{
						src: "pwa-512x512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "any maskable",
					},
				],
			},
		}),
	],
	base: "./",
	define: {
		__ROSTER_VERSIONS__: JSON.stringify(rosterVersions),
	},
	test: {
		environment: "jsdom",
		exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**"],
	},
});
