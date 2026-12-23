# Solmarina Grand Prix

[![Competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/clytjpgemini/solmarina-gp-mf/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/clytjpgemini/solmarina-gp-mf/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

An original, zero-dependency, **true-3D WebGL2** arcade kart racer built for the [make.fun Best Kart Racer Game competition](https://make.fun/c/best-kart-racer-game-20261222-1600). Runs offline from static files with no build step, no external network calls, and procedural Web Audio sound synthesis.

## Features

- **3 Original 3D Circuits with Elevation, Banking & Branching Shortcuts**:
  1. **Solmarina Viaduct** — Sun-drenched Mediterranean coastal grand prix featuring a multi-arch stone viaduct, sparkling turquoise bay, terracotta villas, striped lighthouse, grandstands with bunting, and an elevated **Pier Jump Shortcut**.
  2. **Saffron Gorge** — Golden-hour terracotta canyon featuring red-rock mesa cliffs, a carved natural stone arch, timber mining trestle, desert cacti, and a **Cliffside Ramp Shortcut**.
  3. **Lantern Quay** — Cobalt-violet twilight harbor illuminated by warm-amber paper lantern garlands, lit dockside cafes, moored boats, and a **Lantern-Arch Boardwalk Shortcut**.
- **8 Articulated Multi-Part 3D Karts**: Distinct color-coded liveries (`Vega`, `Kora`, `Bram`, `Nyx`, `Taro`, `Sora`, `Lio`, `Mina`) with beveled nose cones, sidepods, rear spoilers, twin chrome exhausts, spinning alloy wheels (front pair steers), leaning drivers with visored helmets and waving scarves, and grounded contact shadows.
- **Arcade Hop-and-Drift & 3-Tier Mini-Turbo**: Hop into controlled drifts to charge `Tier 1 Cyan` -> `Tier 2 Gold` -> `Tier 3 Magenta` spark bursts with dual plasma exhaust flames and FOV kick.
- **Comeback Items & Clear Pre-Hit Telegraphs**: `Turbo Surge`, `Pulse Disc` (homing energy disc with luminous trail, red/gold target lock-on ring & HUD warning), `Tar Slick` (yellow/black danger ring), `Aegis Dome` (hexagonal shield), and `Overdrive Bolt` (trailing comeback boost). Hits spin the kart **exactly one crisp 360° yaw rotation** with orbiting gold stars and an expanding shockwave ring.
- **Zero-Dependency Procedural Stack**: Custom WebGL2 Blinn-Phong + hemisphere + Fresnel rim shaders, mipmapped Canvas procedural textures, sky dome shader, and Web Audio API synth.

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Accelerate / Brake | `W` / `S` or `Up` / `Down` | Hold button / Auto-drive option |
| Steer | `A` / `D` or `Left` / `Right` | Click **Mouse Steer** toggle |
| Hop & Drift | `Space` or `Shift` | — |
| Use Item | `E` or `Enter` | Left-click |
| Pause / Restart / Mute | `P` / `R` / `M` | Click HUD buttons |

## Architecture (`game/src/`)

- `main.js` — `SolmarinaGame`, fixed-timestep 60Hz simulation loop and race state machine
- `tracks.js` — 3D Catmull-Rom spline circuits, banking, branching shortcut decks, surface queries
- `physics.js` — arcade kart physics, hop-drift 3-tier mini-turbo, exact single-spin hit recovery
- `items.js` — comeback item table, spinning prism crates, homing discs, lock-on telegraphs, tar slicks, shields
- `ai.js` — 8-racer roster, racing-line apex targeting, corner drifting, shortcut & item tactics
- `camera.js` — 4x4 matrix math and dynamic chase/drift/grid/finish camera framing
- `gl.js` — WebGL2 context, lit/sky/FX shader programs, procedural mipmapped Canvas textures
- `meshes.js` — procedural 3D geometry builders for banked tracks, shortcuts, karts, and landmarks
- `renderer.js` — multi-pass 3D world, articulated karts, shadows, particles, telegraphs, confetti
- `hud.js` — HiDPI 2D canvas HUD, minimap with shortcut, drift gauge, threat badge, standings
- `input.js` — unified keyboard and mouse input controller
- `audio.js` — procedural Web Audio API sound engine

## Local Play & Dossier Check

```bash
node serve.ts
# Open http://localhost:8080

# Generate deterministic dossier
mkdir out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Licensed under the [MIT License](LICENSE).
