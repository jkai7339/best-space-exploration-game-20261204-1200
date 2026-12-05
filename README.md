# Stellar Drift — Survey of the Aurelia Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jkai7339/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jkai7339/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Stellar Drift — an original top-down space exploration game built for make.fun's "Make the best space exploration game" bounty. Fly the survey ship *Wayfarer* through the Aurelia Reach: scan eight distinct worlds, scoop drifting resource caches, map violet anomalies, dodge the asteroid belt, and bring the lost beacon home.

## About

- **The Reach:** a seeded 3600×2400 star system — a glowing central star, nebulae, 420 twinkling background stars, and eight named worlds on widening orbits: desert Vesper, ocean Kestrel, volcanic Tarn, ice Ilyra, ringed giant Morvain, storm Sable, jungle Ostra and dark Nyx.
- **The mission:** survey all 8 worlds, gather 120 resource units (helium-3, titanium, xenocrystals, survey data), find the lost beacon among three anomalies, then dock at Wayfarer Station. A mission checklist tracks every objective live.
- **The ship:** WASD / arrow-key thrust with drag physics, click-to-fly autopilot, E to scan a nearby world (with a visible scan ring), fuel that drains on thrust and refills at the station, hull damage from asteroid strikes, and a solar-flare warning beat.
- **The log:** a discovery log records every survey, scoop, strike and warning with a mission timestamp, and a minimap shows the whole Reach, the viewport, and every unsurveyed world.
- **Feel:** engine-flame particles, pickup sparkles, survey bursts, pulsing unsurveyed worlds, a camera that follows the ship, and fully synthesised WebAudio sound — engine hum, scan sweeps, pickup chimes and a win fanfare. No audio files, no network requests.
- **Tech:** plain HTML5 Canvas and ES modules, no engine and no libraries. The game is static files under `game/` and runs offline from any static server. The same `?seed=` always builds the same Reach, and `?shot=title|survey|anomaly|complete` stages a real play-through frame for the screenshots.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Fly with WASD / arrows, click to set a course, E to scan, P to pause, M to mute, R to restart.

## Enter it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=jkai7339&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
