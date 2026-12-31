# CricFuzz Development Guide 🛠️

This document covers the setup, build process, and architecture for developers contributing to CricFuzz.

## Technologies

- **Vite**: Fast build tool
- **TypeScript**: Strictly typed development
- **Preact**: Lightweight React alternative
- **Signals**: High-performance reactive state management
- **Tailwind CSS**: Utility-first CSS
- **Biome**: Fast formatter and linter
- **Vitest & Playwright**: Unit and E2E testing
- **Lucide Icons**: Consistent, beautiful icons
- **CSS animations**: Control transitions respect reduced motion preferences

## Prerequisites

- Node.js 26 (matches CI)
- pnpm 12

## Setup

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Typecheck & lint
pnpm typecheck
pnpm lint

# Run unit tests (single pass)
pnpm test:run

# Run E2E tests
pnpm test:e2e

# Build for production
pnpm build

# Preview production build
pnpm preview
```

## Production Build

Vite writes the production site to `dist/`. Setup loads first. Starting a match requests the simulation and live UI in parallel with the two rosters. The results screen loads when the match ends. Tailwind scans the HTML and TSX templates.

The service worker precaches the application, including the deferred screens, icons and Latin variable fonts. It caches selected team rosters on demand. Each roster URL includes a digest of its contents so a roster change invalidates only that team's cached URL. An offline start requires both rosters to have been cached on the device.

## Mobile performance checks

Run `pnpm build` and then `pnpm benchmark:mobile` with Playwright Chromium installed. To compare two versions, keep the previous production output in a separate directory and pass both paths to the command.

```bash
pnpm benchmark:mobile /tmp/cricfuzz-before/dist dist
```

The benchmark serves local builds on loopback and alternates their order. It reports medians from five fresh Chromium contexts per build after one warm-up. The emulated viewport is 390 × 844 at 2× pixel density with 4× CPU throttling, 1.6 Mbps download bandwidth and 80 ms latency. The default mode blocks service workers and external HTTPS requests to isolate cold startup. This excludes third-party font delays in older builds.

- `paintMs` measures first contentful paint.
- `initialJsBytes` totals encoded script bytes at setup, including service worker registration.
- `startMs` measures the Start Match click until the pause control enters the DOM.
- `matchTaskMs` measures Chromium task time during a seeded T20 at maximum speed, including the results screen. Playwright advances the match clock by 30 seconds. Use this measure to compare browser work on the same machine. It includes automation overhead and does not measure battery consumption or frame rate.

Run `pnpm benchmark:mobile --offline` to enable the service worker, start a match online and confirm that only India and Australia were cached. Each run then goes offline, reloads and plays the match from setup through results. In this mode, `initialJsBytes` describes cached bodies, not network traffic.

Every run checks both scorecards and compares the match outcome across builds. Compare builds with identical simulation rules and rosters.

## Project Structure

```
cricfuzz/
├── src/
│   ├── components/      # Preact UI components
│   ├── data/            # Team metadata and commentary templates
│   ├── engine/          # Simulation, orchestration, stats, and commentary
│   ├── hooks/           # Reusable Preact hooks
│   ├── styles/          # Event animation CSS
│   ├── test/            # Vitest unit tests & Playwright E2E specs
│   ├── types/           # Shared TypeScript interfaces
│   ├── utils/           # Math, overs formatting, flags, and color helpers
│   ├── App.tsx          # Main App component
│   ├── main.tsx         # Entry point
│   └── style.css        # Tailwind directives
├── public/
│   └── teams/           # Team JSON rosters (T20, ODI, Test)
├── docs/                # Vision, design, audit findings, and action plan
├── index.html           # Entry HTML
├── tsconfig.json        # TypeScript config
├── vite.config.js       # Vite + Preact + PWA config
└── package.json         # Dependencies and scripts
```
