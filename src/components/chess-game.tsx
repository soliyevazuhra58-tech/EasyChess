"use client";

import { useMemo, useState, type DragEvent } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeftRight, RotateCcw, Undo2, Crown, Clock3 } from "lucide-react";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const glyphs: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
};
const promotions = ["q", "r", "b", "n"] as const;

function formatMoveList(history: string[]) {
  const rows: { number: number; white: string; black: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({ number: i / 2 + 1, white: history[i], black: history[i + 1] ?? "" });
  }
  return rows;
}

export function ChessGame() {
  const [fen, setFen] = useState(() => new Chess().fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [targets, setTargets] = useState<Square[]>([]);
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [pending, setPending] = useState<{ from: Square; to: Square; color: "w" | "b" } | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const game = useMemo(() => new Chess(fen), [fen]);
  const board = game.board();
  const history = game.history();
  const rows = formatMoveList(history);
  const turnLabel = game.isCheckmate() ? "Checkmate" : game.isDraw() ? "Draw" : game.isCheck() ? "Check" : game.turn() === "w" ? "White to move" : "Black to move";

  function commitMove(from: Square, to: Square, promotion?: string) {
    const next = new Chess(fen);
    try {
      const move = next.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!move) return false;
      setFen(next.fen());
      setLastMove({ from: move.from, to: move.to });
      setSelected(null);
      setTargets([]);
      setPending(null);
      return true;
    } catch {
      return false;
    }
  }

  function attemptMove(from: Square, to: Square) {
    const piece = game.get(from);
    const isPromotion = piece?.type === "p" && ((piece.color === "w" && to.endsWith("8")) || (piece.color === "b" && to.endsWith("1")));
    if (isPromotion) {
      const legal = game.moves({ square: from, verbose: true }).some((move) => move.to === to && move.promotion);
      if (legal) setPending({ from, to, color: piece.color });
      return;
    }
    commitMove(from, to);
  }

  function chooseSquare(square: Square) {
    if (pending || game.isGameOver()) return;
    const piece = game.get(square);
    if (selected && targets.includes(square)) {
      attemptMove(selected, square);
      return;
    }
    if (piece?.color === game.turn()) {
      setSelected(square);
      setTargets(game.moves({ square, verbose: true }).map((move) => move.to));
    } else {
      setSelected(null);
      setTargets([]);
    }
  }

  function onDragStart(event: DragEvent, square: Square) {
    const piece = game.get(square);
    if (!piece || piece.color !== game.turn() || game.isGameOver()) {
      event.preventDefault();
      return;
    }
    setSelected(square);
    setTargets(game.moves({ square, verbose: true }).map((move) => move.to));
    event.dataTransfer.setData("text/plain", square);
    event.dataTransfer.effectAllowed = "move";
  }

  function undo() {
    const next = new Chess(fen);
    const undone = next.undo();
    if (!undone) return;
    setFen(next.fen());
    setLastMove(null);
    setSelected(null);
    setTargets([]);
    setPending(null);
  }

  function reset() {
    setFen(new Chess().fen());
    setLastMove(null);
    setSelected(null);
    setTargets([]);
    setPending(null);
  }

  const ranks = orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const cols = orientation === "w" ? files : [...files].reverse();

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="mx-auto w-full max-w-[720px]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]"><Crown size={20} /></div>
            <div className="min-w-0"><p className="text-sm font-extrabold">Casual game</p><p className="text-xs text-[var(--muted)]">Local · Two players</p></div>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--accent-strong)]">{turnLabel}</span>
        </div>
        <div className="overflow-hidden rounded-xl shadow-[0_12px_38px_rgba(25,35,25,.13)] ring-1 ring-black/10">
          <div className="grid grid-cols-8">
            {ranks.flatMap((rank) => cols.map((file, colIndex) => {
              const square = `${file}${rank}` as Square;
              const piece = board[8 - rank][files.indexOf(file)];
              const isLight = (files.indexOf(file) + rank) % 2 === 1;
              const isSelected = selected === square;
              const isTarget = targets.includes(square);
              const isLast = lastMove?.from === square || lastMove?.to === square;
              const isKingInCheck = game.isCheck() && piece?.type === "k" && piece.color === game.turn();
              const label = piece ? `${piece.color === "w" ? "White" : "Black"} ${piece.type}` : square;
              return <div key={square} onClick={() => chooseSquare(square)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const from = e.dataTransfer.getData("text/plain") as Square; if (from) attemptMove(from, square); }} className={`relative flex aspect-square cursor-pointer items-center justify-center select-none transition-colors duration-100 ${isLight ? "bg-[#eeeed2]" : "bg-[#779656]"} ${isSelected ? "!bg-[#baca44]" : ""} ${isLast && !isSelected ? "after:absolute after:inset-0 after:bg-[#f6f669]/35" : ""} ${isKingInCheck ? "!bg-[#e66b5b]" : ""}`} aria-label={label}>
                {colIndex === 0 && <span className={`absolute left-1 top-0.5 z-10 text-[10px] font-bold sm:text-xs ${isLight ? "text-[#779656]" : "text-[#eeeed2]"}`}>{rank}</span>}
                {rank === (orientation === "w" ? 1 : 8) && <span className={`absolute bottom-0 right-1 z-10 text-[10px] font-bold sm:text-xs ${isLight ? "text-[#779656]" : "text-[#eeeed2]"}`}>{file}</span>}
                {piece && <span draggable onDragStart={(e) => onDragStart(e, square)} className={`relative z-[2] cursor-grab text-[clamp(27px,7vw,66px)] leading-none transition-transform duration-150 hover:scale-105 active:cursor-grabbing ${piece.color === "w" ? "text-white [text-shadow:0_2px_3px_rgba(0,0,0,.8),0_0_1px_#222]" : "text-[#20251f] [text-shadow:0_1px_1px_rgba(255,255,255,.25)]"}`}>{glyphs[piece.color + piece.type]}</span>}
                {isTarget && <span className={piece ? "absolute z-[1] h-[92%] w-[92%] rounded-full border-[5px] border-black/20" : "absolute h-[28%] w-[28%] rounded-full bg-black/20"} />}
              </div>;
            }))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]"><span className="h-2.5 w-2.5 rounded-full bg-[#779656]" /> Legal moves highlighted <span className="ml-2">·</span> {history.length} ply</div>
          <div className="flex gap-2">
            <button onClick={undo} disabled={!history.length} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold transition hover:bg-[var(--surface-soft)] disabled:opacity-35"><Undo2 size={14} /> Undo</button>
            <button onClick={() => setOrientation((value) => value === "w" ? "b" : "w")} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold transition hover:bg-[var(--surface-soft)]"><ArrowLeftRight size={14} /> Flip</button>
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold transition hover:bg-[var(--surface-soft)]"><RotateCcw size={14} /> New game</button>
          </div>
        </div>
      </section>

      <aside className="surface overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--line)] p-4">
          <div className="flex items-center justify-between"><h2 className="text-sm font-extrabold">Game details</h2><Clock3 size={17} className="text-[var(--muted)]" /></div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className={`rounded-xl p-3 ${game.turn() === "w" ? "bg-[var(--accent-soft)]" : "surface-soft"}`}><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">White</p><p className="mt-1 text-sm font-extrabold">Player 1</p></div>
            <div className={`rounded-xl p-3 ${game.turn() === "b" ? "bg-[var(--accent-soft)]" : "surface-soft"}`}><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Black</p><p className="mt-1 text-sm font-extrabold">Player 2</p></div>
          </div>
          {game.isGameOver() && <p className="mt-3 rounded-lg bg-[var(--accent-soft)] p-3 text-sm font-bold text-[var(--accent-strong)]">{game.isCheckmate() ? `${game.turn() === "w" ? "Black" : "White"} wins by checkmate.` : "The game is drawn."}</p>}
        </div>
        <div className="p-4">
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Move history</h3>
          {rows.length ? <div className="max-h-[360px] overflow-y-auto app-scrollbar">
            <div className="grid grid-cols-[42px_1fr_1fr] gap-x-2 text-xs">
              {rows.map((row) => <div key={row.number} className="contents"><span className="py-2 text-[var(--muted)]">{row.number}.</span><span className="rounded-md px-2 py-2 font-bold">{row.white}</span><span className="rounded-md px-2 py-2 font-bold">{row.black}</span></div>)}
            </div>
          </div> : <div className="rounded-xl bg-[var(--surface-soft)] px-4 py-8 text-center"><p className="text-sm font-bold">No moves yet</p><p className="mt-1 text-xs text-[var(--muted)]">Make the first move to begin.</p></div>}
        </div>
      </aside>

      {pending && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Choose promotion piece"><div className="surface w-full max-w-xs rounded-2xl p-5 shadow-2xl"><h3 className="text-base font-extrabold">Promote your pawn</h3><p className="mt-1 text-xs text-[var(--muted)]">Choose the piece you want.</p><div className="mt-4 grid grid-cols-4 gap-2">{promotions.map((type) => <button key={type} onClick={() => commitMove(pending.from, pending.to, type)} className="surface-soft rounded-xl py-3 text-4xl transition hover:bg-[var(--accent-soft)]" aria-label={type}>{glyphs[pending.color + type]}</button>)}</div><button onClick={() => setPending(null)} className="mt-3 w-full rounded-lg border border-[var(--line)] py-2 text-xs font-bold">Cancel</button></div></div>}
    </div>
  );
}
