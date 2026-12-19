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
- [x] Phase 5 — Supabase email/password and Google OAuth flows, session refresh, player profile editing, and row-level security schema
- [x] Phase 6 — private online rooms, invite codes, quick matchmaking, legal-move client, Supabase Broadcast synchronization, and Presence indicators
- [x] Phase 7 — daily Lichess puzzle, legal move trainer, hints, timer, puzzle progress/streak schema, and four-level interactive Chess Academy
- [x] Phase 8 — Stockfish analysis workspace, interactive analysis board, PGN import, move navigation, principal variation, depth control, and authenticated Lichess Masters Opening Explorer
- [~] Phase 9 — initial PGN replay/review, move-by-move position navigation, profile leaderboard, and saved-game schema (engine grading and verified ratings remain pending)

The Stockfish lite single-threaded JS/WASM files are copied from the npm package into `public/stockfish` by the `postinstall` script. The engine is distributed under GPL-3.0; review license obligations before distributing the application. Implementation status does not imply that a production build or browser test has passed. Backend-dependent features will not be presented as live until configured and tested.

## Supabase setup (Phase 5)
1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and add the Project URL and **publishable** key from the Supabase dashboard. Never use a service-role or secret key in a `NEXT_PUBLIC_` variable.
3. Run `supabase/schema.sql` in the Supabase SQL Editor to create the player profile table, signup trigger, and row-level security policies.
4. In Supabase Auth URL Configuration, set your site URL and add `http://localhost:3000/auth/callback` plus your deployed domain's `/auth/callback` as allowed redirect URLs.
5. To enable Google sign-in, configure Google as an Auth provider in Supabase and add its provider credentials.

The app can be deployed without these values, but account features remain unavailable until the Supabase project is configured. Run `npm run typecheck`, `npm run lint`, and `npm run build` after installing dependencies; no build or live-auth verification has been run from this change.

## Multiplayer setup (Phase 6)
1. Complete the Supabase setup above and sign in with two separate player accounts (two browsers or devices).
2. Run `supabase/multiplayer.sql` in the Supabase SQL Editor after `supabase/schema.sql`.
3. In Supabase Dashboard → Realtime Settings, disable public access if you want private-channel authorization to be mandatory. The game channels are created as private and RLS policies restrict access to the two assigned players.
4. Open `/play/online`, create a room and share its six-character code, or use Quick match from a second account.

Multiplayer currently synchronizes legal moves, room state, and online presence. The current client performs chess legality checks and the database limits updates to the player whose turn it is, but a hostile client could still attempt to submit a fabricated FEN/PGN. Do not use this MVP for rated/competitive play until server-side move validation, clock enforcement, reconnect recovery, and end-to-end browser tests are added. Online clocks are not yet active; time-control selection is stored with the room for the next iteration.

## Puzzles and lessons setup (Phase 7)
1. Run `supabase/puzzles.sql` after `supabase/schema.sql` to enable saved puzzle attempts, puzzle rating, daily streaks, and the leaderboard.
2. The daily puzzle is fetched server-side from the public Lichess API and cached for one hour. Easy Chess uses the official puzzle FEN when supplied and can reconstruct the position from the source PGN as a fallback.
3. The Chess Academy includes Beginner, Intermediate, Advanced, and Expert paths with short lessons and knowledge checks. Lesson completion currently stays in the browser session.

Lichess puzzle ratings describe source-puzzle difficulty. Easy Chess's practice rating and streaks are a separate, lightweight progress system. Puzzle answers are currently checked in the browser; do not treat the practice leaderboard as a competitive anti-cheat rating until answer verification is moved server-side. If the Lichess API is unavailable, the daily puzzle cannot load.

## Opening explorer and analysis setup (Phase 8)
1. The analysis board and Stockfish engine run locally in the browser; the engine assets are copied by the existing `postinstall` script.
2. Create a Lichess API token for the authenticated Masters Opening Explorer and add it as the server-only environment variable `LICHESS_API_TOKEN` in Vercel (and `.env.local` for local development). Never prefix this token with `NEXT_PUBLIC_`.
3. The app queries the Masters database for the current position and played UCI move sequence. If no token is configured, the analysis board and Stockfish still work, but opening database statistics remain unavailable.

## Game review and leaderboard setup (Phase 9)
1. Run `supabase/game-review.sql` after `supabase/schema.sql` to create the saved-games table and its row-level security policies.
2. Open `/review` to paste a PGN or load the sample game. The review tool validates and replays the moves, lets you navigate every position, and links to the Stockfish analysis workspace for deeper evaluation.
3. Open `/leaderboards` to see public player profiles ranked by rating or games played. Supabase must be configured and the profile schema must exist.

**Phase 9 scope note:** PGN review currently provides move replay and position navigation; automatic Stockfish move grades, accuracy percentages, and game-review summaries are not implemented yet. The leaderboard currently sorts profile rating and game-count fields. Ratings are not yet updated from verified rated games, and the saved-games table is a schema foundation rather than an already-connected automatic game recorder. Do not use these rankings for competitive play until server-side game validation and rating updates are implemented.
