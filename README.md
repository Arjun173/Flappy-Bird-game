# Flappy Bird — Phaser 4 + Vite

A polished Flappy Bird clone built with **Phaser 4 (`4.3.0`)**, **TypeScript**, and **Vite**, using **Arcade Physics** and **100% procedural graphics** generated with `Graphics.generateTexture()` (zero external image or audio asset files).

## Features

- **100% Procedural Graphics (`generateTexture`)**: Multi-stop day sky, glowing sun, layered parallax clouds/city/hills/bushes, scrolling striped ground, 3-frame animated bird (+ crash pose), shaded pipes, scoreboard card, medals, and buttons.
- **Arcade Physics & Responsive Controls**: Spacebar, Up Arrow, or pointer click/tap to flap, with hang-time-to-dive pitch animation and squash-and-stretch feedback.
- **Fair Procedural Pipes & Progression**: Distance-based pipe spawning with randomized gaps constrained for reachability and gentle speed scaling.
- **Scoreboard & Persistence**: Live score counter, `localStorage` best-score tracking, animated Game Over score count-up, Bronze/Silver/Gold/Platinum medals, and a one-click Restart button.
- **Procedural Web Audio**: Synthesized flap, point chime, milestone fanfare, crash, and UI click sounds with a persistent mute toggle.

## Getting Started

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
