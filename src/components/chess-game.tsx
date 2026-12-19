"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeftRight, RotateCcw, Undo2, Crown, Clock3, Pause, Play, Bot, ScanSearch } from "lucide-react";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const pieceAsset = (color: "w" | "b", type: string) => `/pieces/cburnett/${color}${type.toUpperCase()}.svg`;
const promotions = ["q", "r", "b", "n"] as const;
const controls = [
  { id: "bullet", label: "Bullet · 1 + 0", seconds: 60, increment: 0, category: "Bullet" },
  { id: "bullet2", label: "Bullet · 2 + 1", seconds: 120, increment: 1, category: "Bullet" },
  { id: "blitz3", label: "Blitz · 3 + 0", seconds: 180, increment: 0, category: "Blitz" },
  { id: "blitz5", label: "Blitz · 5 + 0", seconds: 300, increment: 0, category: "Blitz" },
  { id: "blitz5i", label: "Blitz · 5 + 3", seconds: 300, increment: 3, category: "Blitz" },
  { id: "rapid10", label: "Rapid · 10 + 0", seconds: 600, increment: 0, category: "Rapid" },
  { id: "rapid15", label: "Rapid · 15 + 10", seconds: 900, increment: 10, category: "Rapid" },
  { id: "classical30", label: "Classical · 30 + 0", seconds: 1800, increment: 0, category: "Classical" },
] as const;

function formatMoveList(history: string[]) {
  const rows: { number: number; white: string; black: string }[] = [];
  for (let i = 0; i < history.length; i += 2) rows.push({ number: i / 2 + 1, white: history[i], black: history[i + 1] ?? "" });
  return rows;
}

function formatTime(total: number) {
  const safe = Math.max(0, total);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ChessGame({ initialMode = "computer" }: { initialMode?: "computer" | "local" }) {
  const [fen, setFen] = useState(() => new Chess().fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [targets, setTargets] = useState<Square[]>([]);
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [pending, setPending] = useState<{ from: Square; to: Square; color: "w" | "b" } | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [controlId, setControlId] = useState<string>("rapid10");
  const [clocks, setClocks] = useState({ w: 600, b: 600 });
  const [paused, setPaused] = useState(false);
  const [timeoutWinner, setTimeoutWinner] = useState<"w" | "b" | null>(null);
  const [gameMode, setGameMode] = useState<"computer" | "local">(initialMode);
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [engineStatus, setEngineStatus] = useState("Loading engine…");
  const [evaluation, setEvaluation] = useState<string>("—");
  const [suggestedMove, setSuggestedMove] = useState<string>("");
  const [analysing, setAnalysing] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const fenRef = useRef(fen);
  const gameModeRef = useRef(gameMode);
  const purposeRef = useRef<"move" | "analysis">("move");
  const activeSearchFenRef = useRef<string | null>(null);
  fenRef.current = fen;
  gameModeRef.current = gameMode;
  const game = useMemo(() => new Chess(fen), [fen]);
  const control = controls.find((item) => item.id === controlId) ?? controls[5];
  const controlRef = useRef(control);
  controlRef.current = control;
  const board = game.board();
  const history = game.history();
  const rows = formatMoveList(history);
  const finished = game.isGameOver() || timeoutWinner !== null;
  const turnLabel = timeoutWinner ? `${timeoutWinner === "w" ? "White" : "Black"} wins on time` : game.isCheckmate() ? "Checkmate" : game.isDraw() ? "Draw" : game.isCheck() ? "Check" : game.turn() === "w" ? "White to move" : "Black to move";

  useEffect(() => {
    let worker: Worker;
    try {
      worker = new Worker("/stockfish/stockfish-19-lite-single.js");
      workerRef.current = worker;
      worker.onmessage = (event: MessageEvent<string>) => {
        const line = String(event.data);
        if (line === "uciok") { worker.postMessage("isready"); return; }
        if (line === "readyok") { setEngineStatus("Ready"); return; }
        if (line.startsWith("info ") && line.includes(" score ")) {
          const cp = line.match(/score cp (-?\d+)/);
          const mate = line.match(/score mate (-?\d+)/);
          if (cp) setEvaluation((Number(cp[1]) / 100).toFixed(2));
          else if (mate) setEvaluation("Mate in " + mate[1]);
          const pv = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)/);
          if (pv) setSuggestedMove(pv[1]);
        }
        if (line.startsWith("bestmove ")) {
          const searchFen = activeSearchFenRef.current;
          activeSearchFenRef.current = null;
          if (!searchFen || searchFen !== fenRef.current) { setAnalysing(false); return; }
          const uci = line.split(/\s+/)[1];
          if (purposeRef.current === "analysis") { setSuggestedMove(uci === "(none)" ? "No legal move" : uci); setAnalysing(false); return; }
          if (uci && uci !== "(none)" && gameModeRef.current === "computer") {
            const current = new Chess(fenRef.current);
            try {
              const move = current.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, ...(uci.length > 4 ? { promotion: uci[4] as "q" | "r" | "b" | "n" } : {}) });
              if (move) { setFen(current.fen()); fenRef.current = current.fen(); setLastMove({ from: move.from, to: move.to }); setClocks((value) => ({ ...value, [move.color]: value[move.color] + controlRef.current.increment })); }
            } catch { setEngineStatus("Engine move rejected"); }
          }
        }
      };
      worker.onerror = () => setEngineStatus("Engine failed to load");
      worker.postMessage("uci");
    } catch { setEngineStatus("Engine unavailable"); }
    return () => { workerRef.current?.terminate(); workerRef.current = null; };
  }, []);

  useEffect(() => {
    if (gameMode !== "computer" || game.turn() === playerColor || finished || paused || pending || engineStatus !== "Ready") return;
    purposeRef.current = "move";
    activeSearchFenRef.current = fen;
    workerRef.current?.postMessage("position fen " + fen);
    workerRef.current?.postMessage("go depth 10");
  }, [fen, gameMode, playerColor, finished, paused, pending, engineStatus]);
  useEffect(() => {
    if (paused || finished || pending) return;
    const timer = window.setInterval(() => {
      setClocks((current) => {
        const side = game.turn();
        return { ...current, [side]: Math.max(0, current[side] - 1) };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fen, paused, finished, pending, game]);

  useEffect(() => {
    if (finished || timeoutWinner) return;
    const side = game.turn();
    if (clocks[side] === 0) setTimeoutWinner(side === "w" ? "b" : "w");
  }, [clocks, game, finished, timeoutWinner]);

  function commitMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    const next = new Chess(fen);
    try {
      const move = next.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!move) return false;
      if (control.increment) setClocks((current) => ({ ...current, [move.color]: current[move.color] + control.increment }));
      setFen(next.fen());
      setLastMove({ from: move.from, to: move.to });
      setSelected(null);
      setTargets([]);
      setPending(null);
      return true;
    } catch { return false; }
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
    if (pending || finished || paused || (gameMode === "computer" && game.turn() !== playerColor)) return;
    const piece = game.get(square);
    if (selected && targets.includes(square)) { attemptMove(selected, square); return; }
    if (piece?.color === game.turn()) {
      setSelected(square);
      setTargets(game.moves({ square, verbose: true }).map((move) => move.to));
    } else { setSelected(null); setTargets([]); }
  }

  function onDragStart(event: DragEvent, square: Square) {
    const piece = game.get(square);
    if (!piece || piece.color !== game.turn() || finished || paused || (gameMode === "computer" && game.turn() !== playerColor)) { event.preventDefault(); return; }
    setSelected(square);
    setTargets(game.moves({ square, verbose: true }).map((move) => move.to));
    event.dataTransfer.setData("text/plain", square);
    event.dataTransfer.effectAllowed = "move";
  }

  function undo() {
    workerRef.current?.postMessage("stop");
    activeSearchFenRef.current = null;
    const next = new Chess(fen);
    if (!next.undo()) return;
    if (gameMode === "computer" && next.history().length > 0) next.undo();
    setFen(next.fen());
    fenRef.current = next.fen();
    setLastMove(null);
    setSelected(null);
    setTargets([]);
    setPending(null);
    setTimeoutWinner(null);
  }

  function reset() {
    workerRef.current?.postMessage("stop");
    activeSearchFenRef.current = null;
    const start = new Chess().fen();
    setFen(start); fenRef.current = start;
    setClocks({ w: control.seconds, b: control.seconds });
    setLastMove(null);
    setSelected(null);
    setTargets([]);
    setPending(null);
    setTimeoutWinner(null);
    setPaused(false);
  }

  function changeMode(mode: "computer" | "local") {
    workerRef.current?.postMessage("stop");
    activeSearchFenRef.current = null;
    setGameMode(mode);
    const start = new Chess().fen();
    setFen(start); fenRef.current = start;
    setClocks({ w: control.seconds, b: control.seconds });
    setLastMove(null); setSelected(null); setTargets([]); setPending(null); setTimeoutWinner(null); setPaused(false);
    setSuggestedMove(""); setEvaluation("—");
  }

  function changePlayerColor(color: "w" | "b") {
    workerRef.current?.postMessage("stop");
    activeSearchFenRef.current = null;
    setPlayerColor(color); setOrientation(color);
    const start = new Chess().fen();
    setFen(start); fenRef.current = start;
    setClocks({ w: control.seconds, b: control.seconds });
    setLastMove(null); setSelected(null); setTargets([]); setPending(null); setTimeoutWinner(null); setPaused(false);
    setSuggestedMove(""); setEvaluation("—");
  }

  function analysePosition() {
    if (engineStatus !== "Ready" || finished || analysing) return;
    purposeRef.current = "analysis";
    activeSearchFenRef.current = fen;
    setAnalysing(true); setSuggestedMove("Calculating…");
    workerRef.current?.postMessage("stop");
    workerRef.current?.postMessage("position fen " + fen);
    workerRef.current?.postMessage("go depth 14");
  }

  function changeControl(id: string) {
    workerRef.current?.postMessage("stop");
    activeSearchFenRef.current = null;
    const next = controls.find((item) => item.id === id);
    if (!next) return;
    setControlId(id);
    const start = new Chess().fen();
    setFen(start); fenRef.current = start;
    setClocks({ w: next.seconds, b: next.seconds });
    setLastMove(null);
    setSelected(null);
    setTargets([]);
    setPending(null);
    setTimeoutWinner(null);
    setPaused(false);
  }

  const ranks = orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const cols = orientation === "w" ? files : [...files].reverse();

  return (
    <div className="mx-auto grid w-full max-w-[1160px] items-start gap-5 xl:grid-cols-[minmax(0,760px)_320px] xl:gap-7">
      <section className="mx-auto w-full max-w-[760px]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]"><Crown size={20} /></div>
            <div className="min-w-0"><p className="text-sm font-extrabold">{gameMode === "computer" ? "Play vs computer" : "Casual game"}</p><p className="text-xs text-[var(--muted)]">{gameMode === "computer" ? "Stockfish AI · " + engineStatus : "Local · Two players"} · {control.category}</p></div>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--accent-strong)]">{turnLabel}</span>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
          <label className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]"><Bot size={15} /> Mode</label>
          <select value={gameMode} onChange={(e) => changeMode(e.target.value as "computer" | "local")} className="rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 text-xs font-bold text-[var(--foreground)]"><option value="computer">Play vs computer</option><option value="local">Two players · Local</option></select>
          {gameMode === "computer" && <select value={playerColor} onChange={(e) => changePlayerColor(e.target.value as "w" | "b")} aria-label="Choose your color" className="rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 text-xs font-bold text-[var(--foreground)]"><option value="w">Play as White</option><option value="b">Play as Black</option></select>}
          <span className="flex-1" />
          <label className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]"><Clock3 size={15} /> Time control</label>
          <select value={controlId} onChange={(e) => changeControl(e.target.value)} className="max-w-full rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 text-xs font-bold text-[var(--foreground)] outline-none focus:ring-2 focus:ring-[var(--accent)]">
            {["Bullet", "Blitz", "Rapid", "Classical"].map((group) => <optgroup key={group} label={group}>{controls.filter((item) => item.category === group).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>)}
          </select>
          <button onClick={() => setPaused((value) => !value)} disabled={finished} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold transition hover:bg-[var(--surface-soft)] disabled:opacity-40">{paused ? <Play size={14} /> : <Pause size={14} />}{paused ? "Resume" : "Pause"}</button>
        </div>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <div className={`flex items-center justify-between rounded-xl border p-3 ${game.turn() === "b" && !finished ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--surface)]"}`}><div><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Black · {gameMode === "computer" ? (playerColor === "b" ? "You" : "Stockfish") : "Player 2"}</p><p className="text-xs text-[var(--muted)]">Black pieces</p></div><p className={`font-mono text-2xl font-black tabular-nums ${clocks.b <= 10 ? "text-red-500" : ""}`}>{formatTime(clocks.b)}</p></div>
          <div className={`flex items-center justify-between rounded-xl border p-3 ${game.turn() === "w" && !finished ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--surface)]"}`}><div><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">White · {gameMode === "computer" ? (playerColor === "w" ? "You" : "Stockfish") : "Player 1"}</p><p className="text-xs text-[var(--muted)]">White pieces</p></div><p className={`font-mono text-2xl font-black tabular-nums ${clocks.w <= 10 ? "text-red-500" : ""}`}>{formatTime(clocks.w)}</p></div>
        </div>
        <div className={`overflow-hidden rounded-xl shadow-[0_12px_38px_rgba(25,35,25,.13)] ring-1 ring-black/10 ${paused ? "opacity-75" : ""}`}>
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
              return <div key={square} onClick={() => chooseSquare(square)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const from = e.dataTransfer.getData("text/plain") as Square; if (from && !paused && !finished) attemptMove(from, square); }} className={`chess-square relative flex aspect-square cursor-pointer items-center justify-center select-none transition-colors duration-100 ${isLight ? "bg-[#eeeed2]" : "bg-[#779656]"} ${isSelected ? "!bg-[#baca44]" : ""} ${isLast && !isSelected ? "after:absolute after:inset-0 after:bg-[#f6f669]/35" : ""} ${isKingInCheck ? "!bg-[#e66b5b]" : ""}`} aria-label={label}>
                {colIndex === 0 && <span className={`absolute left-1 top-0.5 z-10 text-[10px] font-bold sm:text-xs ${isLight ? "text-[#779656]" : "text-[#eeeed2]"}`}>{rank}</span>}
                {rank === (orientation === "w" ? 1 : 8) && <span className={`absolute bottom-0 right-1 z-10 text-[10px] font-bold sm:text-xs ${isLight ? "text-[#779656]" : "text-[#eeeed2]"}`}>{file}</span>}
                {piece && <img draggable onDragStart={(e) => onDragStart(e, square)} src={pieceAsset(piece.color, piece.type)} alt={`${piece.color === "w" ? "White" : "Black"} ${piece.type}`} className={`chess-piece relative z-[2] h-[88%] w-[88%] cursor-grab object-contain active:cursor-grabbing ${lastMove?.to === square ? "chess-piece-arrive" : ""}`} />}
                {isTarget && <span className={piece ? "absolute z-[1] h-[92%] w-[92%] rounded-full border-[5px] border-black/20" : "absolute h-[28%] w-[28%] rounded-full bg-black/20"} />}
              </div>;
            }))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]"><span className="h-2.5 w-2.5 rounded-full bg-[#779656]" /> Legal moves highlighted <span className="ml-2">·</span> {history.length} ply</div>
          <div className="flex gap-2">
            <button onClick={undo} disabled={!history.length || timeoutWinner !== null} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold transition hover:bg-[var(--surface-soft)] disabled:opacity-35"><Undo2 size={14} /> Undo</button>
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
          {timeoutWinner && <p className="mt-3 rounded-lg bg-red-500/10 p-3 text-sm font-bold text-red-500">{timeoutWinner === "w" ? "White" : "Black"} wins on time.</p>}
          {!timeoutWinner && game.isGameOver() && <p className="mt-3 rounded-lg bg-[var(--accent-soft)] p-3 text-sm font-bold text-[var(--accent-strong)]">{game.isCheckmate() ? `${game.turn() === "w" ? "Black" : "White"} wins by checkmate.` : "The game is drawn."}</p>}
          <p className="mt-3 text-xs leading-5 text-[var(--muted)]">This is a local pass-and-play game. Both players use the same device.</p>
        </div>
        <div className="border-b border-[var(--line)] p-4">
          <div className="flex items-center justify-between"><h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Position analysis</h3><ScanSearch size={16} className="text-[var(--muted)]" /></div>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-[var(--surface-soft)] p-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Evaluation</p><p className="mt-1 text-lg font-black tabular-nums">{evaluation}</p></div><button onClick={analysePosition} disabled={engineStatus !== "Ready" || finished || analysing || (gameMode === "computer" && game.turn() !== playerColor)} className="rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{analysing ? "Analysing…" : "Analyse"}</button></div>
          {suggestedMove && <p className="mt-2 text-xs text-[var(--muted)]">Engine suggestion: <span className="font-bold text-[var(--foreground)]">{suggestedMove}</span></p>}
        </div>
        <div className="p-4">
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Move history</h3>
          {rows.length ? <div className="max-h-[360px] overflow-y-auto app-scrollbar"><div className="grid grid-cols-[42px_1fr_1fr] gap-x-2 text-xs">{rows.map((row) => <div key={row.number} className="contents"><span className="py-2 text-[var(--muted)]">{row.number}.</span><span className="rounded-md px-2 py-2 font-bold">{row.white}</span><span className="rounded-md px-2 py-2 font-bold">{row.black}</span></div>)}</div></div> : <div className="rounded-xl bg-[var(--surface-soft)] px-4 py-8 text-center"><p className="text-sm font-bold">No moves yet</p><p className="mt-1 text-xs text-[var(--muted)]">Make the first move to begin.</p></div>}
        </div>
      </aside>

      {pending && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Choose promotion piece"><div className="surface w-full max-w-xs rounded-2xl p-5 shadow-2xl"><h3 className="text-base font-extrabold">Promote your pawn</h3><p className="mt-1 text-xs text-[var(--muted)]">Choose the piece you want.</p><div className="mt-4 grid grid-cols-4 gap-2">{promotions.map((type) => <button key={type} onClick={() => commitMove(pending.from, pending.to, type)} className="surface-soft rounded-xl py-3 text-4xl transition hover:bg-[var(--accent-soft)]" aria-label={type}><img src={pieceAsset(pending.color, type)} alt={type} className="mx-auto h-14 w-14 object-contain" /></button>)}</div><button onClick={() => setPending(null)} className="mt-3 w-full rounded-lg border border-[var(--line)] py-2 text-xs font-bold">Cancel</button></div></div>}
    </div>
  );
}
