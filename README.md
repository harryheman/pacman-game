# Pacman - a neon arcade

![Screenshot](./public/screenshot.png)

[▶ Play on Netlify](https://pacman-game-web.netlify.app/)

Classic Pacman with a neon look: a maze, dots, power pellets and four ghosts with
different personalities. The game runs entirely in the browser.

**Stack:** Vite 8, React 19, TypeScript, Canvas 2D, Tailwind CSS v4, shadcn/ui.

## Running

```bash
npm install
npm run dev
```

Open the address Vite prints (usually `http://localhost:5173`).

Build and preview:

```bash
npm run build
npm run preview
```

## Controls

| Key                                | Action                            |
|------------------------------------|-----------------------------------|
| `↑` `↓` `←` `→` or `W` `A` `S` `D` | Move                              |
| `Esc`                              | Pause / resume                    |
| `Space` or `Enter`                 | Start, pause / resume, next level |
| Swipe across the board             | Move on mobile                    |
| On-screen d-pad                    | Move on mobile                    |

## Rules

- A dot is **+10**, a power pellet is **+50**, a ghost in chase mode is **+200 / 400 / 800 / 1600**.
- A power pellet scares the ghosts for a few seconds - that's when you can eat them.
- Bonus for clearing a level: **+600**, and more with every level.
- An extra life every **10,000** points.
- The high score and the sound setting are saved in `localStorage`.

## Features

- Smooth grid movement and teleporting through the tunnels.
- Four ghosts (Blinky, Pinky, Inky, Clyde) with different chase targets,
  scatter/chase modes and a return to the house after being eaten.
- Levels with ever faster ghosts, lives, score, high score.
- Procedural sound effects on the Web Audio API, with an option to turn them off.
- Responsive layout and on-screen buttons for mobile devices.
- shadcn/ui interface: cards, buttons, badges, progress, dialogs, switch,
  tooltips.

## Structure

```
src/
  components/
    control-pad.tsx     - on-screen d-pad
    pacman-icon.tsx     - Pacman SVG icon
    ui/                 - shadcn/ui components
  game/
    maze.ts             - map, grid utilities, ghost definitions
    engine.ts           - game logic, movement, AI, collisions, levels
    render.ts           - Canvas 2D rendering
    sound.ts            - Web Audio sound effects
  hooks/
    use-pacman.ts       - engine-to-React glue, keyboard and swipes
  App.tsx               - interface and dialogs
```
