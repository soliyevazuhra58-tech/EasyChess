"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Activity, ChevronLeft, ChevronRight, Download, RotateCcw, Search, Sparkles, Upload } from "lucide-react";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const glyphs: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
};
type ExplorerMove = { uci: string; san: string; white: number; draws: number; black: number; averageRating?: number; opening?: { eco: string; name: string } | null };
type ExplorerData = { opening?: { eco: string; name: string } | null; white: number; draws: number; black: number; moves: ExplorerMove[]; topGames?: { id: string; year: number; white: { name: string; rating: number }; black: { name: string; rating: number }; winner: string | null }[] };

export function AnalysisStudio() {
  const [fen, setFen] = useState(() => new Chess().fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [targets, setTargets] = useState<Square[]>([]);
  const [depth, setDepth] = useState(14);
  const [engineStatus, setEngineStatus] = useState("Loading engine…");
  const [evaluation, setEvaluation] = useState("—");
  const [bestMove, setBestMove] = useState("—");
  const [pv, setPv] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [explorer, setExplorer] = useState<ExplorerData | null>(null);
  const [explorerError, setExplorerError] = useState("");
  const [explorerLoading, setExplorerLoading] = useState(false);
  const [pgn, setPgn] = useState("");
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const workerRef = useRef<Worker | null>(null);
  const fenRef = useRef(fen);
  const historyRef = useRef<string[]>(moves);
  const game = useMemo(() => new Chess(fen), [fen]);
  const board = game.board();
  const currentTurn = game.turn();
  const moveList = useMemo(() => {
    const replay = new Chess();
    const rows: { number: number; white: string; black: string }[] = [];
    moves.forEach((uci, index) => {
      try {
        const move = replay.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, ...(uci.length > 4 ? { promotion: uci[4] as "q" | "r" | "b" | "n" } : {}) });
        if (index % 2 === 0) rows.push({ number: Math.floor(index / 2) + 1, white: move.san, black: "" });
        else rows[rows.length - 1].black = move.san;
      } catch { /* A loaded custom FEN may not start from the standard board. */ }
    });
    return rows;
  }, [moves]);

  fenRef.current = fen;
  historyRef.current = moves;

  const applyMove = useCallback((from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") => {
    const next = new Chess(fenRef.current);
    try {
      const move = next.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!move) return;
      setFen(next.fen());
      fenRef.current = next.fen();
      setMoves((old) => [...old, move.from + move.to + (move.promotion || "")]);
      setSelected(null);
      setTargets([]);
    } catch { /* Ignore illegal moves. */ }
  }, []);

  useEffect(() => {
    let worker: Worker;
    try {
      worker = new Worker("/stockfish/stockfish-19-lite-single.js");
      workerRef.current = worker;
      worker.onmessage = (event: MessageEvent<string>) => {
        const line = String(event.data);
        if (line === "uciok") worker.postMessage("isready");
        if (line === "readyok") setEngineStatus("Ready");
        if (line.startsWith("info ") && line.includes(" score ")) {
          const cp = line.match(/score cp (-?\d+)/);
          const mate = line.match(/score mate (-?\d+)/);
          if (cp) setEvaluation((Number(cp[1]) / 100).toFixed(2));
          if (mate) setEvaluation(`M${mate[1]}`);
          const pvMatch = line.match(/ pv (.+)$/);
          if (pvMatch) {
            const uciMoves = pvMatch[1].trim().split(/\s+/).slice(0, 8);
            const replay = new Chess(fenRef.current);
            const san: string[] = [];
            for (const uci of uciMoves) {
              try {
                const move = replay.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, ...(uci.length > 4 ? { promotion: uci[4] as "q" | "r" | "b" | "n" } : {}) });
                if (move) san.push(move.san); else break;
              } catch { break; }
            }
            setPv(san);
          }
        }
        if (line.startsWith("bestmove ")) {
          const uci = line.split(/\s+/)[1];
          setBestMove(uci && uci !== "(none)" ? uci.slice(0, 2) + " → " + uci.slice(2, 4) : "No legal move");
          setSearching(false);
        }
      };
      worker.onerror = () => setEngineStatus("Engine failed to load");
      worker.postMessage("uci");
    } catch { setEngineStatus("Engine unavailable"); }
    return () => { workerRef.current?.terminate(); workerRef.current = null; };
  }, []);

  useEffect(() => {
    if (engineStatus !== "Ready") return;
    const worker = workerRef.current;
    if (!worker) return;
    worker.postMessage("stop");
    setSearching(true);
    setEvaluation("…");
    setBestMove("…");
    setPv([]);
    worker.postMessage("position fen " + fen);
    worker.postMessage("go depth " + depth);
  }, [fen, depth, engineStatus]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setExplorerLoading(true);
      setExplorerError("");
      try {
        const params = new URLSearchParams({ fen: new Chess().fen(), play: moves.join(",") });
        const response = await fetch("/api/openings?" + params.toString(), { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Opening database unavailable.");
        setExplorer(data as ExplorerData);
      } catch (error) {
        if (!controller.signal.aborted) {
          setExplorer(null);
          setExplorerError(error instanceof Error ? error.message : "Opening database unavailable.");
        }
      } finally {
        if (!controller.signal.aborted) setExplorerLoading(false);
      }
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [moves]);

  function chooseSquare(square: Square) {
    const piece = game.get(square);
    if (selected && targets.includes(square)) {
      const moving = game.get(selected);
      const promote = moving?.type === "p" && ((moving.color === "w" && square.endsWith("8")) || (moving.color === "b" && square.endsWith("1")));
      applyMove(selected, square, promote ? "q" : undefined);
      return;
    }
    if (piece?.color === currentTurn) {
      setSelected(square);
      setTargets(game.moves({ square, verbose: true }).map((move) => move.to));
    } else {
      setSelected(null);
      setTargets([]);
    }
  }

  function loadPgn() {
    try {
      const imported = new Chess();
      imported.loadPgn(pgn);
      const history = imported.history({ verbose: true });
      setMoves(history.map((move) => move.from + move.to + (move.promotion || "")));
      setFen(imported.fen());
      fenRef.current = imported.fen();
      setSelected(null);
      setTargets([]);
      setExplorerError("");
    } catch {
      setExplorerError("PGN could not be loaded. Check its format and legal moves.");
    }
  }

  function stepBack() {
    if (!moves.length) return;
    const nextMoves = moves.slice(0, -1);
    const replay = new Chess();
    try {
      nextMoves.forEach((uci) => replay.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, ...(uci.length > 4 ? { promotion: uci[4] as "q" | "r" | "b" | "n" } : {}) }));
      setMoves(nextMoves);
      setFen(replay.fen());
      fenRef.current = replay.fen();
    } catch { resetBoard(); }
  }

  function resetBoard() {
    const start = new Chess().fen();
    setFen(start);
    fenRef.current = start;
    setMoves([]);
    setSelected(null);
    setTargets([]);
    setPgn("");
  }

  function playExplorerMove(uci: string) {
    applyMove(uci.slice(0, 2) as Square, uci.slice(2, 4) as Square, uci.length > 4 ? uci[4] as "q" | "r" | "b" | "n" : undefined);
  }

  const total = explorer ? explorer.white + explorer.draws + explorer.black : 0;
  const ranks = orientation === "w" ? [8,7,6,5,4,3,2,1] : [1,2,3,4,5,6,7,8];
  const cols = orientation === "w" ? files : [...files].reverse();

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-strong)]"><Activity size={14}/> Analysis workspace</p><h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Opening Explorer & Analysis</h1><p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Explore master-game statistics, test opening ideas, and analyse positions with Stockfish.</p></div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--muted)]"><span className={engineStatus === "Ready" ? "h-2 w-2 rounded-full bg-emerald-500" : "h-2 w-2 rounded-full bg-amber-500"}/>{engineStatus}</span>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="surface rounded-2xl p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-extrabold">Analysis board</h2><p className="mt-1 text-xs text-[var(--muted)]">{game.isCheck() ? "Check" : game.isGameOver() ? "Game finished" : currentTurn === "w" ? "White to move" : "Black to move"} · {moves.length} half-moves</p></div><button onClick={() => setOrientation((value) => value === "w" ? "b" : "w")} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold hover:bg-[var(--surface-soft)]">Flip board</button></div>
          <div className="mx-auto grid w-full max-w-[650px] grid-cols-8 overflow-hidden rounded-xl shadow-xl ring-1 ring-black/10">
            {ranks.flatMap((rank) => cols.map((file, colIndex) => {
              const square = `${file}${rank}` as Square;
              const piece = board[8-rank][files.indexOf(file)];
              const light = (files.indexOf(file) + rank) % 2 === 1;
              const target = targets.includes(square);
              return <button key={square} onClick={() => chooseSquare(square)} aria-label={piece ? `${piece.color === "w" ? "White" : "Black"} ${piece.type} on ${square}` : square} className={`relative flex aspect-square items-center justify-center ${light ? "bg-[#eeeed2]" : "bg-[#779656]"} ${selected === square ? "!bg-[#baca44]" : ""} ${target ? "after:absolute after:inset-0 after:bg-black/10" : ""}`}>
                {colIndex === 0 && <span className={`absolute left-1 top-0.5 z-10 text-[9px] font-bold sm:text-xs ${light ? "text-[#779656]" : "text-[#eeeed2]"}`}>{rank}</span>}
                {rank === (orientation === "w" ? 1 : 8) && <span className={`absolute bottom-0 right-1 z-10 text-[9px] font-bold sm:text-xs ${light ? "text-[#779656]" : "text-[#eeeed2]"}`}>{file}</span>}
                {piece && <span className={`relative z-[1] select-none text-[clamp(25px,6.5vw,62px)] leading-none ${piece.color === "w" ? "text-white [text-shadow:0_2px_3px_#333]" : "text-[#20251f]"}`}>{glyphs[piece.color + piece.type]}</span>}
                {target && <span className={piece ? "absolute h-[90%] w-[90%] rounded-full border-4 border-black/20" : "absolute h-[25%] w-[25%] rounded-full bg-black/20"}/>}
              </button>;
            }))}
          </div>
          <div className="mx-auto mt-3 flex max-w-[650px] flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2"><button onClick={stepBack} disabled={!moves.length} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold disabled:opacity-40"><ChevronLeft size={15}/> Back</button><button onClick={resetBoard} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold"><RotateCcw size={14}/> Reset</button></div>
            <span className="text-xs text-[var(--muted)]">Tap a piece, then its destination square.</span>
          </div>
          <div className="mx-auto mt-4 max-w-[650px] rounded-xl bg-[var(--surface-soft)] p-3">
            <div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Move list</p><span className="text-[10px] text-[var(--muted)]">{moves.length} ply</span></div>
            <div className="flex min-h-8 flex-wrap gap-x-3 gap-y-1 text-xs">{moveList.length ? moveList.map((row) => <span key={row.number} className="whitespace-nowrap"><span className="mr-1 text-[var(--muted)]">{row.number}.</span><b>{row.white}</b> <span className="text-[var(--muted)]">{row.black}</span></span>) : <span className="text-[var(--muted)]">Make moves on the board or import a PGN.</span>}</div>
          </div>
          <div className="mx-auto mt-3 max-w-[650px]">
            <label className="mb-2 block text-xs font-bold text-[var(--muted)]">Import PGN</label>
            <div className="flex flex-col gap-2 sm:flex-row"><textarea value={pgn} onChange={(event) => setPgn(event.target.value)} placeholder={'[Event "Game"]\n1. e4 e5 2. Nf3 Nc6'} rows={2} className="min-w-0 flex-1 resize-y rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-xs outline-none focus:border-[var(--accent)]"/><button onClick={loadPgn} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-extrabold text-white"><Upload size={14}/> Load PGN</button></div>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="surface overflow-hidden rounded-2xl">
            <div className="border-b border-[var(--line)] p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-extrabold">Stockfish analysis</h2><Sparkles size={17} className="text-[var(--accent-strong)]"/></div><p className="mt-1 text-xs text-[var(--muted)]">Local browser engine · depth {depth}</p></div>
            <div className="grid grid-cols-2 gap-3 p-4"><div className="rounded-xl bg-[var(--surface-soft)] p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Evaluation</p><p className="mt-1 text-2xl font-black tabular-nums">{evaluation}</p></div><div className="rounded-xl bg-[var(--surface-soft)] p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Best move</p><p className="mt-2 text-sm font-extrabold">{bestMove}</p></div></div>
            <div className="px-4 pb-4"><div className="mb-2 flex items-center justify-between text-xs"><label htmlFor="analysis-depth" className="font-bold text-[var(--muted)]">Search depth</label><b>{depth}</b></div><input id="analysis-depth" type="range" min="8" max="20" value={depth} onChange={(event) => setDepth(Number(event.target.value))} className="w-full accent-[var(--accent)]"/><p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Principal variation</p><p className="mt-1 min-h-8 text-sm font-semibold leading-6">{searching ? "Thinking…" : pv.length ? pv.join(" · ") : "Waiting for engine…"}</p></div>
          </section>

          <section className="surface overflow-hidden rounded-2xl">
            <div className="border-b border-[var(--line)] p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-extrabold">Opening Explorer</h2><Search size={16} className="text-[var(--muted)]"/></div><p className="mt-1 text-xs text-[var(--muted)]">Master games database</p></div>
            {explorerLoading && <p className="p-4 text-xs text-[var(--muted)]">Looking up this position…</p>}
            {explorerError && !explorerLoading && <div className="p-4"><p className="text-xs leading-5 text-[var(--muted)]">{explorerError}</p><a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-bold text-[var(--accent-strong)]">Create a Lichess API token ↗</a></div>}
            {explorer && !explorerLoading && <>
              <div className="p-4">{explorer.opening ? <><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">{explorer.opening.eco}</p><p className="mt-1 text-base font-black">{explorer.opening.name}</p></> : <p className="text-sm font-bold">Opening not identified yet</p>}<p className="mt-1 text-xs text-[var(--muted)]">{total.toLocaleString()} master games in this position</p></div>
              <div className="mx-4 mb-3 flex h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]"><span className="bg-[#789b68]" style={{width:total ? explorer.white/total*100+"%" : "0%"}}/><span className="bg-[#b7b7b7]" style={{width:total ? explorer.draws/total*100+"%" : "0%"}}/><span className="bg-[#c77a6e]" style={{width:total ? explorer.black/total*100+"%" : "0%"}}/></div>
              <div className="grid grid-cols-3 px-4 pb-3 text-center text-[10px]"><div><b className="text-[#789b68]">{total ? Math.round(explorer.white/total*100) : 0}%</b><p className="text-[var(--muted)]">White wins</p></div><div><b>{total ? Math.round(explorer.draws/total*100) : 0}%</b><p className="text-[var(--muted)]">Draws</p></div><div><b className="text-[#c77a6e]">{total ? Math.round(explorer.black/total*100) : 0}%</b><p className="text-[var(--muted)]">Black wins</p></div></div>
              <div className="border-t border-[var(--line)] p-3"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Popular continuations · tap to play</p>{explorer.moves.slice(0,8).map((move) => {const count=move.white+move.draws+move.black;return <button key={move.uci} onClick={()=>playExplorerMove(move.uci)} className="mb-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-[var(--surface-soft)]"><b className="w-10">{move.san}</b><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-soft)]"><span className="block h-full rounded-full bg-[var(--accent)]" style={{width:total?Math.min(100,count/Math.max(1,...explorer.moves.map((m)=>m.white+m.draws+m.black))*100)+"%":"0%"}}/></span><span className="w-12 text-right text-[var(--muted)]">{count.toLocaleString()}</span></button>})}</div>
            </>}
          </section>
        </aside>
      </div>
      <p className="text-[10px] leading-5 text-[var(--muted)]">Stockfish runs on your device. Opening statistics are supplied by Lichess master games and require a server-side Lichess API token.</p>
    </div>
  );
}
