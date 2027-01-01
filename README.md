# CricFuzz 🏏

[![Deploy to GitHub Pages](https://github.com/jzfdav/cricfuzz/actions/workflows/deploy.yml/badge.svg)](https://github.com/jzfdav/cricfuzz/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

![Preact](https://img.shields.io/badge/Preact-673AB7?style=for-the-badge&logo=preact&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Biome](https://img.shields.io/badge/Biome-60a5fa?style=for-the-badge&logo=biome&logoColor=white)

A premium cricket match simulation engine built with TypeScript, Preact, and Tailwind CSS. Experience realistic, ball-by-ball simulations across T20, ODI, and Test match formats.

## 🚀 Play Now

**Live Demo**: [https://jzfdav.github.io/cricfuzz/](https://jzfdav.github.io/cricfuzz/)

The latest version is automatically deployed to GitHub Pages.

## Features

- **Multiple Match Formats**: T20 (20 overs), ODI (50 overs), and Test (4 innings)
- **Bilateral Series**: Select 2, 3, 5 or 7 matches at one venue. Watch live, fast-forward a match or simulate the remaining fixtures. The series dashboard keeps scorecards, leading run scorers and wicket takers for each saved series.
- **Tri-series**: Pick three teams and a T20 or ODI format. Each pair plays once or twice before the top two meet in a final. League wins earn two points and ties earn one each. Equal points are separated by net run rate, wins, then selection order. A tied final shares the title. The final counts toward player totals only, leaving the league table unchanged.
- **World Cup**: All ten teams play nine rounds of T20 or ODI cricket. Simulate the 45-match league or play through the entire tournament. The same points and net run rate rules apply as in the tri-series. First plays fourth and second plays third. The higher league seed advances from a tied semifinal, and a tied final shares the title. Use the round selector to revisit league scorecards.
- **Realistic Simulation**: Probability-based engine with dynamic modifiers based on player attributes and match format.
- **Phased Gameplay**: Realistic "Powerplay", "Middle Overs", and "Death Overs" pacing.
- **Match Summary**: Dynamic "Man of the Match" announcer and impact summary.
- **Detailed Scorecards**: Visual worm graphs and detailed batting/bowling stats.
- **10 International Teams**: India, Australia, England and more.

## Saving and resuming

Bilateral series, tri-series and World Cups save automatically after each live delivery and each completed fixture. Use **Save & exit** to wait for a confirmed save before leaving. Open **Saved competitions** on the home screen and select **Resume** to continue. Live matches reopen paused. Use **Review** to revisit a completed competition or **Delete** to remove one.

Saves include the original squads, scorecards, standings and knockout progress. They stay in IndexedDB in this browser profile on this site. Clearing site data or closing a private browsing session can erase them. Quick matches are temporary.

## Disclaimer

**CricFuzz is a non-commercial, educational project.**

All player names, team names, and likenesses used in this simulation are for identification purposes only. This project is not affiliated with, endorsed by, or sponsored by the ICC, BCCI, Cricket Australia, or any other official cricket board or players' association.

All data is simulated and does not reflect real-world performance or events.

## Development

For instructions on setting up the project locally, building for production, or understanding the code architecture, please see the **[Development Guide](DEVELOPMENT.md)**.

## Deployment

This project uses **GitHub Actions** for deployment.
Any push to the `main` branch automatically builds and deploys the Preact app to GitHub Pages.

- **URL**: `https://jzfdav.github.io/cricfuzz/`
- **Workflow**: `.github/workflows/deploy.yml`

## License

MIT
