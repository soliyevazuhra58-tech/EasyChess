import { ChessGame } from "@/components/chess-game";

export default function PlayPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-strong)]">Play chess</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Your board. Your move.</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Play against Stockfish or switch to local two-player mode. Includes legal moves, clocks, move history, and position analysis.</p>
      </div>
      <ChessGame />
    </div>
  );
}
