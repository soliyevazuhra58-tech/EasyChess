"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Activity, ArrowLeft, ArrowRight, FileUp, RotateCcw, Trophy } from "lucide-react";

const sample = '[Event "Casual game"]\n[Site "Easy Chess"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 *';

export function GameReview() {
  const [pgn, setPgn] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [cursor, setCursor] = useState(0);
  const review = useMemo(() => {
    if (!loaded || !pgn.trim()) return null;
    try {
      const game = new Chess();
      game.loadPgn(pgn);
      const history = game.history({ verbose: true });
      const replay = new Chess();
      const positions = [replay.fen()];
      for (const move of history) {
        replay.move({ from: move.from, to: move.to, promotion: move.promotion });
        positions.push(replay.fen());
      }
      return { history, positions, headers: game.getHeaders(), result: game.isCheckmate() ? (game.turn() === "w" ? "0-1" : "1-0") : game.isDraw() ? "½-½" : game.getHeaders().Result || "*", finalFen: game.fen() };
    } catch {
      return null;
    }
  }, [loaded, pgn]);

  function load(value = pgn) {
    setError("");
    try {
      const game = new Chess();
      game.loadPgn(value);
      if (!game.history().length) throw new Error("This PGN has no moves.");
      setPgn(value);
      setLoaded(true);
      setCursor(0);
    } catch (cause) {
      setLoaded(false);
      setError(cause instanceof Error ? cause.message : "Could not read this PGN. Check its format.");
    }
  }

  const currentFen = review?.positions[Math.min(cursor, (review?.positions.length ?? 1) - 1)];
  const current = useMemo(() => {
    if (!currentFen) return new Chess();
    return new Chess(currentFen);
  }, [currentFen]);
  const board = current.board();
  const pieces: Record<string,string> = { wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟" };
  const headers = review?.headers ?? {};

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent-strong)]"><Activity size={14}/> Game review</p><h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Understand every move.</h1><p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Import a PGN to replay the game, inspect every position, and continue with the Stockfish analysis board.</p></div><Link href="/analysis" className="inline-flex w-fit items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold hover:bg-[var(--surface-soft)]"><Activity size={15}/> Open analysis</Link></header>
    {!review ? <section className="surface rounded-2xl p-5 sm:p-7"><div className="mb-4 flex items-center gap-3"><div className="rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--accent-strong)]"><FileUp size={21}/></div><div><h2 className="font-extrabold">Import a chess game</h2><p className="mt-1 text-xs text-[var(--muted)]">Paste a PGN or try the sample game.</p></div></div><textarea value={pgn} onChange={e=>setPgn(e.target.value)} rows={9} placeholder={'[Event "Game"]\n[White "Player 1"]\n[Black "Player 2"]\n\n1. e4 e5 2. Nf3 Nc6 ...'} className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 font-mono text-xs leading-6 outline-none focus:border-[var(--accent)]"/>{error&&<p role="alert" className="mt-3 text-xs text-red-500">{error}</p>}<div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>load()} disabled={!pgn.trim()} className="rounded-xl bg-[var(--accent)] px-5 py-3 text-xs font-extrabold text-white disabled:opacity-40">Review game</button><button onClick={()=>{setPgn(sample);load(sample)}} className="rounded-xl border border-[var(--line)] px-4 py-3 text-xs font-bold">Load sample game</button></div></section> : <>
      <section className="grid gap-3 sm:grid-cols-3"><div className="surface rounded-2xl p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">White</p><p className="mt-1 truncate text-lg font-black">{headers.White || "White"}</p></div><div className="surface rounded-2xl p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Result</p><p className="mt-1 text-lg font-black">{review.result}</p></div><div className="surface rounded-2xl p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Black</p><p className="mt-1 truncate text-lg font-black">{headers.Black || "Black"}</p></div></section>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]"><section className="surface rounded-2xl p-4 sm:p-6"><div className="mx-auto grid w-full max-w-[620px] grid-cols-8 overflow-hidden rounded-xl shadow-lg ring-1 ring-black/10">{board.flatMap((row,r)=>row.map((piece,c)=>{const light=(r+c)%2===0;return <div key={r+"-"+c} className={`flex aspect-square items-center justify-center ${light?"bg-[#eeeed2]":"bg-[#779656]"}`}><span className={`select-none text-[clamp(24px,6vw,58px)] leading-none ${piece?.color==="w"?"text-white [text-shadow:0_2px_3px_#333]":"text-[#20251f]"}`}>{piece?pieces[piece.color+piece.type]:""}</span></div>}))}</div><div className="mx-auto mt-4 flex max-w-[620px] items-center justify-between gap-2"><button onClick={()=>setCursor(v=>Math.max(0,v-1))} disabled={cursor===0} className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold disabled:opacity-40"><ArrowLeft size={14} className="mr-1 inline"/> Previous</button><span className="text-xs font-bold tabular-nums text-[var(--muted)]">{cursor} / {review.history.length} ply</span><button onClick={()=>setCursor(v=>Math.min(review.history.length,v+1))} disabled={cursor===review.history.length} className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold disabled:opacity-40">Next <ArrowRight size={14} className="ml-1 inline"/></button></div><div className="mx-auto mt-4 max-w-[620px]"><input aria-label="Move position" type="range" min="0" max={review.history.length} value={cursor} onChange={e=>setCursor(Number(e.target.value))} className="w-full accent-[var(--accent)]"/></div></section>
      <aside className="surface overflow-hidden rounded-2xl"><div className="border-b border-[var(--line)] p-4"><h2 className="font-extrabold">Move history</h2><p className="mt-1 text-xs text-[var(--muted)]">Select a move to revisit its position.</p></div><div className="max-h-[470px] overflow-y-auto p-3"><button onClick={()=>setCursor(0)} className={`mb-1 w-full rounded-lg px-3 py-2 text-left text-xs ${cursor===0?"bg-[var(--accent-soft)] font-bold text-[var(--accent-strong)]":"hover:bg-[var(--surface-soft)]"}`}>Starting position</button>{review.history.map((move,index)=><button key={index} onClick={()=>setCursor(index+1)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs ${cursor===index+1?"bg-[var(--accent-soft)] text-[var(--accent-strong)]":"hover:bg-[var(--surface-soft)]"}`}><span className="w-7 text-[var(--muted)]">{Math.floor(index/2)+1}{index%2===0?"...":"."}</span><span className="font-extrabold">{move.san}</span><span className="ml-auto text-[10px] text-[var(--muted)]">{move.color==="w"?"White":"Black"}</span></button>)}</div><div className="border-t border-[var(--line)] p-4"><p className="text-xs font-bold">Next step</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Run a deeper engine analysis to evaluate the position and find stronger continuations.</p><Link href="/analysis" className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-[var(--accent-strong)]">Analyse with Stockfish <ArrowRight size={14}/></Link></div></aside></div>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-[var(--muted)]">PGN replay is available locally. Engine move grades and accuracy scoring are the next review upgrade.</p><button onClick={()=>{setLoaded(false);setCursor(0);setError("")}} className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold"><RotateCcw size={14}/> Import another game</button></div>
    </>}
  </div>;
}
