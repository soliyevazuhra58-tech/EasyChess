# EASY CHESS

An original, modern chess platform. Built in phases with a focus on correct chess rules, responsive UX, accessibility, and real online play.

## Stack
- Next.js App Router + React + TypeScript
- Tailwind CSS v4
- Lucide icons
- Framer Motion
- chess.js (legal chess rules engine)
- Stockfish.js 19 lite single-threaded WASM engine (GPL-3.0)

## Development
```bash
npm install
npm run dev
```

## Roadmap
1. Design system, navigation, responsive application shell
2. Complete chessboard and chess rules
3. Game modes and clocks
4. Stockfish analysis
5. Authentication and profiles
6. Real-time multiplayer
7. Puzzles and lessons
8. Opening explorer and analysis
9. Game review and leaderboards
10. Testing, optimization, deployment

## Current progress
- [x] Phase 1 — responsive app shell and dashboard
- [x] Phase 2 — local two-player chessboard, legal move validation, promotion, move list, undo, and board flip
- [x] Phase 3 — Bullet, Blitz, Rapid, and Classical presets; increment clocks; pause/resume; timeout result handling
- [x] Phase 4 — Stockfish browser worker, computer opponent, color selection, engine evaluation, and position analysis

The Stockfish lite single-threaded JS/WASM files are copied from the npm package into `public/stockfish` by the `postinstall` script. The engine is distributed under GPL-3.0; review license obligations before distributing the application. Implementation status does not imply that a production build or browser test has passed. Backend-dependent features will not be presented as live until configured and tested.
