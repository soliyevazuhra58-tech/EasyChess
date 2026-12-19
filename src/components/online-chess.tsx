"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { useRouter } from "next/navigation";
import { Copy, Link2, LoaderCircle, LogIn, Plus, Radio, RotateCcw, Share2, Swords, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type GameRow = {
  id: string;
  invite_code: string;
  white_player_id: string;
  black_player_id: string | null;
  status: "waiting" | "active" | "finished" | "abandoned";
  fen: string;
  pgn: string;
  turn: "w" | "b";
  last_move: { from: Square; to: Square } | null;
  time_control_seconds: number;
  white_time_ms: number;
  black_time_ms: number;
};

type PresencePlayer = { userId: string; name: string; color: "w" | "b" };

const pieceGlyph: Record<string, string> = { wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟" };
const files = ["a","b","c","d","e","f","g","h"];

export function OnlineChess() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [playerName, setPlayerName] = useState("Player");
  const [gameRow, setGameRow] = useState<GameRow | null>(null);
  const [inviteInput, setInviteInput] = useState("");
  const [selected, setSelected] = useState<Square | null>(null);
  const [targets, setTargets] = useState<Square[]>([]);
  const [presence, setPresence] = useState<PresencePlayer[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const [timeControl, setTimeControl] = useState(600);
  const channelRef = useRef<ReturnType<NonNullable<ReturnType<typeof createClient>>["channel"]> | null>(null);
  const rowRef = useRef<GameRow | null>(null);
  const userRef = useRef("");
  const game = useMemo(() => new Chess(gameRow?.fen), [gameRow?.fen]);
  const myColor = gameRow ? (gameRow.white_player_id === userId ? "w" : gameRow.black_player_id === userId ? "b" : null) : null;
  const isMyTurn = Boolean(gameRow && myColor && gameRow.turn === myColor && gameRow.status === "active");
  const board = game.board();

  useEffect(() => {
    let alive = true;
    const supabase = createClient();
    if (!supabase) { setMessage("Supabase is not configured. Add your project URL and publishable key."); return; }
    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (!alive) return;
      if (!user) { router.replace("/auth?next=/play/online"); return; }
      setUserId(user.id);
      userRef.current = user.id;
      setPlayerName(user.user_metadata?.display_name || user.email?.split("@")[0] || "Player");
    });
    return () => { alive = false; };
  }, [router]);

  useEffect(() => { rowRef.current = gameRow; }, [gameRow]);

  const attachRoom = useCallback(async (row: GameRow) => {
    const supabase = createClient();
    if (!supabase) return;
    if (channelRef.current) await supabase.removeChannel(channelRef.current);
    setGameRow(row);
    rowRef.current = row;
    setSelected(null);
    setTargets([]);
    setMessage(row.status === "waiting" ? "Waiting for an opponent to join..." : "Room connected. White moves first.");
    const channel = supabase.channel(`game:${row.id}`, { config: { private: true, presence: { key: userRef.current } } });
    channel
      .on("broadcast", { event: "move" }, ({ payload }) => {
        const incoming = payload as { fen: string; pgn: string; turn: "w" | "b"; last_move: { from: Square; to: Square }; status: GameRow["status"]; by: string };
        const current = rowRef.current;
        if (!current || incoming.by === userRef.current || incoming.status !== current.status && incoming.status !== "finished") return;
        if (incoming.turn !== (current.turn === "w" ? "b" : "w")) return;
        try {
          const verify = new Chess(current.fen);
          const move = verify.move({ from: incoming.last_move.from, to: incoming.last_move.to, promotion: "q" });
          if (!move || verify.fen() !== incoming.fen) return;
          const next = { ...current, fen: incoming.fen, pgn: incoming.pgn, turn: incoming.turn, last_move: incoming.last_move, status: incoming.status };
          setGameRow(next);
          rowRef.current = next;
        } catch { /* Ignore invalid or out-of-order broadcasts; database state remains the recovery source. */ }
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresencePlayer>();
        setPresence(Object.values(state).flat());
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setConnected(true);
          await channel.track({ userId: userRef.current, name: playerName, color: row.white_player_id === userRef.current ? "w" : "b" });
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnected(false);
          setMessage("Realtime connection failed. Check Supabase Realtime authorization and try again.");
        }
      });
    channelRef.current = channel;
  }, [playerName]);

  useEffect(() => {
    return () => {
      const supabase = createClient();
      if (supabase && channelRef.current) void supabase.removeChannel(channelRef.current);
    };
  }, []);

  useEffect(() => {
    if (!gameRow?.id || gameRow.status !== "waiting") return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase.channel(`game-lobby:${gameRow.id}`);
    const timer = window.setInterval(async () => {
      const { data } = await supabase.from("games").select("*").eq("id", gameRow.id).maybeSingle();
      if (data?.status === "active") {
        window.clearInterval(timer);
        await supabase.removeChannel(channel);
        await attachRoom(data as GameRow);
      }
    }, 2500);
    return () => { window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [gameRow?.id, gameRow?.status, attachRoom]);

  async function createRoom() {
    const supabase = createClient();
    if (!supabase || !userId) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.rpc("create_chess_room", { p_time_control_seconds: timeControl }).single();
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    await attachRoom(data as GameRow);
  }

  async function joinRoom(code?: string) {
    const supabase = createClient();
    if (!supabase || !userId) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.rpc("join_chess_room", { p_invite_code: (code ?? inviteInput).trim().toUpperCase() }).single();
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    await attachRoom(data as GameRow);
  }

  async function quickMatch() {
    const supabase = createClient();
    if (!supabase || !userId) return;
    setBusy(true); setMessage("Finding an opponent...");
    const { data, error } = await supabase.rpc("quick_match_chess", { p_time_control_seconds: timeControl }).single();
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    await attachRoom(data as GameRow);
  }

  async function makeMove(from: Square, to: Square) {
    const supabase = createClient();
    const current = rowRef.current;
    if (!supabase || !current || !isMyTurn || !myColor) return;
    const next = new Chess(current.fen);
    let move;
    try { move = next.move({ from, to, promotion: "q" }); } catch { return; }
    if (!move) return;
    const nextStatus = next.isGameOver() ? "finished" : "active";
    const nextRow = { ...current, fen: next.fen(), pgn: next.pgn(), turn: next.turn(), last_move: { from: move.from, to: move.to }, status: nextStatus } as GameRow;
    setBusy(true);
    const { data, error } = await supabase.from("games").update({
      fen: nextRow.fen, pgn: nextRow.pgn, turn: nextRow.turn, last_move: nextRow.last_move, status: nextStatus, updated_at: new Date().toISOString(),
    }).eq("id", current.id).eq("turn", myColor).select("*").single();
    setBusy(false);
    if (error || !data) { setMessage(error?.message ?? "Move was not accepted. Refresh the room."); return; }
    setGameRow(data as GameRow);
    rowRef.current = data as GameRow;
    setSelected(null); setTargets([]);
    await channelRef.current?.send({ type: "broadcast", event: "move", payload: { fen: nextRow.fen, pgn: nextRow.pgn, turn: nextRow.turn, last_move: nextRow.last_move, status: nextStatus, by: userId } });
  }

  function choose(square: Square) {
    if (!isMyTurn || busy || game.isGameOver()) return;
    const piece = game.get(square);
    if (selected && targets.includes(square)) { void makeMove(selected, square); return; }
    if (piece && piece.color === myColor) {
      setSelected(square);
      setTargets(game.moves({ square, verbose: true }).map(move => move.to));
    } else { setSelected(null); setTargets([]); }
  }

  async function copyInvite() {
    if (!gameRow) return;
    await navigator.clipboard.writeText(gameRow.invite_code);
    setMessage("Invite code copied.");
  }

  const opponentId = gameRow ? (myColor === "w" ? gameRow.black_player_id : gameRow.white_player_id) : null;
  const opponentOnline = presence.some(player => player.userId === opponentId);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {!gameRow ? <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-[26px] bg-[#202b24] p-6 text-white sm:p-9">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#b8cdae]"><Swords size={23} /></div>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[.18em] text-[#b8cdae]">Online multiplayer</p>
          <h1 className="mt-2 max-w-md text-3xl font-black leading-tight sm:text-4xl">Your next opponent is one connection away.</h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-white/60">Create a private room, invite a friend, or find another player online.</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button onClick={quickMatch} disabled={busy || !userId} className="inline-flex items-center gap-2 rounded-xl bg-[#a8c497] px-5 py-3 text-sm font-extrabold text-[#1d2a1e] disabled:opacity-50"><Users size={16} /> Quick match</button>
            <button onClick={createRoom} disabled={busy || !userId} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50"><Plus size={16} /> Create private room</button>
          </div>
          <label className="mt-7 block text-xs font-bold text-white/70">Time control<select value={timeControl} onChange={e => setTimeControl(Number(e.target.value))} className="mt-2 block rounded-xl border border-white/15 bg-[#2a382f] px-3 py-2.5 text-sm text-white"><option value={180}>Blitz · 3 min</option><option value={300}>Blitz · 5 min</option><option value={600}>Rapid · 10 min</option><option value={900}>Rapid · 15 min</option></select></label>
        </section>
        <section className="surface rounded-[26px] p-6 sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]"><Link2 size={21} /></div>
          <h2 className="mt-5 text-xl font-extrabold">Join a room</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Have an invite code? Enter it here to join your friend’s game.</p>
          <form onSubmit={e => { e.preventDefault(); void joinRoom(); }} className="mt-6 space-y-3">
            <input value={inviteInput} onChange={e => setInviteInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0,6))} placeholder="6-CHARACTER CODE" maxLength={6} className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-center font-mono text-lg font-black tracking-[.3em] outline-none focus:border-[var(--accent)]" />
            <button disabled={busy || inviteInput.length !== 6 || !userId} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50"><LogIn size={16} /> Join game</button>
          </form>
        </section>
      </div> : <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="mx-auto w-full max-w-[680px]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--accent-strong)]">Live game</p><h1 className="mt-1 text-2xl font-black">{gameRow.status === "waiting" ? "Waiting for opponent" : game.isGameOver() ? "Game finished" : isMyTurn ? "Your move" : "Opponent’s turn"}</h1></div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold text-[var(--accent-strong)]"><span className={connected ? "h-2 w-2 rounded-full bg-green-500" : "h-2 w-2 rounded-full bg-amber-500"} />{connected ? "Realtime connected" : "Connecting..."}</span>
          </div>
          <div className="mb-3 flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Black</p><p className="text-sm font-extrabold">{gameRow.black_player_id ? (myColor === "b" ? "You" : "Opponent") : "Waiting..."}</p></div><span className="text-xs text-[var(--muted)]">{gameRow.black_player_id && opponentOnline ? "Online" : gameRow.black_player_id ? "Offline" : "No opponent yet"}</span></div>
          <div className="grid grid-cols-8 overflow-hidden rounded-xl shadow-xl ring-1 ring-black/10">
            {Array.from({length:64},(_,i)=>{
              const row=Math.floor(i/8), col=i%8, rank=8-row, file=files[col], square=`${file}${rank}` as Square;
              const piece=board[row][col], light=(row+col)%2===0, active=selected===square, target=targets.includes(square), last=gameRow.last_move?.from===square||gameRow.last_move?.to===square;
              return <button key={square} onClick={()=>choose(square)} aria-label={piece?`${piece.color==="w"?"White":"Black"} ${piece.type} on ${square}`:square} className={`relative flex aspect-square items-center justify-center ${light?"bg-[#eeeed2]":"bg-[#779656]"} ${active?"!bg-[#baca44]":""} ${last?"after:absolute after:inset-0 after:bg-yellow-300/30":""}`}>
                {col===0&&<span className={`absolute left-1 top-0.5 text-[9px] font-bold ${light?"text-[#779656]":"text-[#eeeed2]"}`}>{rank}</span>}
                {piece&&<span className={`relative z-10 text-[clamp(24px,6vw,58px)] leading-none ${piece.color==="w"?"text-white [text-shadow:0_2px_3px_#333]":"text-[#20251f]"}`}>{pieceGlyph[piece.color+piece.type]}</span>}
                {target&&<span className={piece?"absolute inset-1 rounded-full border-4 border-black/20":"absolute h-1/4 w-1/4 rounded-full bg-black/20"}/>}
              </button>;
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[var(--muted)]">{gameRow.status==="waiting"?"Share the code so another player can join.":isMyTurn?"Select a piece, then a highlighted square.":"Waiting for the opponent’s move."}</p><button onClick={()=>{setGameRow(null);rowRef.current=null;setPresence([]);setConnected(false);}} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-bold">Leave board</button></div>
        </section>
        <aside className="surface space-y-4 rounded-2xl p-5">
          <div><h2 className="text-sm font-extrabold">Game room</h2><p className="mt-1 text-xs text-[var(--muted)]">Share this code with your opponent.</p><div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] p-3"><span className="flex-1 text-center font-mono text-2xl font-black tracking-[.25em]">{gameRow.invite_code}</span><button onClick={copyInvite} aria-label="Copy invite code" className="rounded-lg border border-[var(--line)] p-2"><Copy size={16}/></button></div></div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3"><div className="flex items-center gap-2 text-xs font-bold"><Radio size={15}/> Connection status</div><p className="mt-2 text-xs text-[var(--muted)]">{connected?"Connected to the game channel.":"Connecting to the game channel..."}</p></div>
          <div><div className="flex items-center gap-2 text-xs font-bold"><Users size={15}/> Players online</div><div className="mt-2 space-y-2">{presence.map(p=><div key={p.userId} className="flex items-center justify-between rounded-lg border border-[var(--line)] p-2 text-xs"><span>{p.name}{p.userId===userId?" (you)":""}</span><span className="text-green-600">Online</span></div>)}</div></div>
          {gameRow.status==="waiting"&&<button onClick={()=>void joinRoom(gameRow.invite_code)} disabled={busy||gameRow.white_player_id===userId} className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-xs font-extrabold text-white disabled:opacity-50">Join this room as Black</button>}
          <p className="text-[10px] leading-5 text-[var(--muted)]">Moves are checked against legal chess rules in the browser and stored in the room. Competitive anti-cheat validation is a later server-side hardening task.</p>
        </aside>
      </div>}
      {busy&&<p className="flex items-center gap-2 text-xs text-[var(--muted)]"><LoaderCircle size={14} className="animate-spin"/> Working...</p>}
      {message&&<p role="status" className="rounded-xl bg-[var(--accent-soft)] p-3 text-xs leading-5 text-[var(--accent-strong)]">{message}</p>}
    </div>
  );
}
