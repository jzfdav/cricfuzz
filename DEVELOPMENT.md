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

The production build is optimized with:
- **Minification**: JavaScript and CSS are minified using Vite/Terser
- **Tree Shaking**: Unused code is eliminated
- **Asset Optimization**: Tailwind CSS is purged to include only used classes
- **PWA Support**: Offline precaching via `vite-plugin-pwa`

Build output is in the `dist/` directory, ready for deployment to GitHub Pages or any static host.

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
