import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
	plugins: [
		preact(),
		tailwindcss(),
		VitePWA({
			registerType: "autoUpdate",
			includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon.png"],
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
		__APP_VERSION__: JSON.stringify(new Date().toISOString()),
	},
	test: {
		environment: "jsdom",
		exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**"],
	},
});
