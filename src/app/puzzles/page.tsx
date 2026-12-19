"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Chess, type Square } from "chess.js";
import { Check, Clock3, Flame, Lightbulb, RotateCcw, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Puzzle = { id:string; rating:number; plays:number; themes:string[]; fen:string; solution:string[]; sourceUrl:string };
type Stats = { puzzle_rating:number; solved_count:number; current_streak:number; best_streak:number };
type Attempt = { puzzle_id:string; solved:boolean; elapsed_seconds:number; created_at:string };
const glyphs:Record<string,string>={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
const files=["a","b","c","d","e","f","g","h"];

export default function PuzzlesPage(){
  const [puzzle,setPuzzle]=useState<Puzzle|null>(null),[fen,setFen]=useState(""),[step,setStep]=useState(0);
  const [selected,setSelected]=useState<Square|null>(null),[targets,setTargets]=useState<Square[]>([]);
  const [seconds,setSeconds]=useState(0),[hint,setHint]=useState(false),[status,setStatus]=useState("loading"),[message,setMessage]=useState("");
  const [stats,setStats]=useState<Stats|null>(null),[history,setHistory]=useState<Attempt[]>([]);
  const [leaders,setLeaders]=useState<{name:string;rating:number;solved:number;streak:number}[]>([]);
  const [userId,setUserId]=useState("");
  const board=useMemo(()=>fen?new Chess(fen).board():[],[fen]);
  const current=useMemo(()=>fen?new Chess(fen):null,[fen]);

  const loadPuzzle=useCallback(async()=>{
    setStatus("loading");setMessage("");setStep(0);setSeconds(0);setHint(false);setSelected(null);setTargets([]);
    try{const r=await fetch("/api/puzzles/daily",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error);setPuzzle(d);setFen(d.fen);setStatus("playing");}
    catch(e){setStatus("error");setMessage(e instanceof Error?e.message:"Puzzle unavailable.");}
  },[]);
  useEffect(()=>{void loadPuzzle();},[loadPuzzle]);
  useEffect(()=>{if(status!=="playing")return;const id=window.setInterval(()=>setSeconds(s=>s+1),1000);return()=>window.clearInterval(id);},[status]);
  useEffect(()=>{
    let alive=true;
    async function load(){
      const db=createClient();if(!db)return;
      const {data:{user}}=await db.auth.getUser();if(!alive||!user)return;setUserId(user.id);
      const [s,a,l]=await Promise.all([
        db.from("puzzle_stats").select("puzzle_rating,solved_count,current_streak,best_streak").eq("user_id",user.id).maybeSingle(),
        db.from("puzzle_attempts").select("puzzle_id,solved,elapsed_seconds,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(8),
        db.from("puzzle_stats").select("user_id,puzzle_rating,solved_count,current_streak").order("puzzle_rating",{ascending:false}).limit(5)
      ]);
      if(!alive)return;if(s.data)setStats(s.data as Stats);if(a.data)setHistory(a.data as Attempt[]);
      if(l.data?.length){const ids=l.data.map(x=>x.user_id);const {data:p}=await db.from("profiles").select("id,display_name").in("id",ids);const names=new Map((p??[]).map(x=>[x.id,x.display_name]));setLeaders(l.data.map(x=>({name:names.get(x.user_id)||"Player",rating:x.puzzle_rating,solved:x.solved_count,streak:x.current_streak})));}
    }
    void load();return()=>{alive=false;};
  },[]);
  async function record(){
    const db=createClient();if(!db||!userId||!puzzle)return;
    const {error}=await db.from("puzzle_attempts").insert({user_id:userId,puzzle_id:puzzle.id,solved:true,elapsed_seconds:seconds,puzzle_rating:puzzle.rating});
    if(error&&error.code!=="23505")setMessage("Solved, but progress could not be saved.");
    const {data}=await db.from("puzzle_stats").select("puzzle_rating,solved_count,current_streak,best_streak").eq("user_id",userId).maybeSingle();if(data)setStats(data as Stats);
    const {data:attempts}=await db.from("puzzle_attempts").select("puzzle_id,solved,elapsed_seconds,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(8);if(attempts)setHistory(attempts as Attempt[]);
  }
  function move(from:Square,to:Square){
    if(!puzzle||status!=="playing"||!current)return;
    const next=new Chess(fen);let played;const expected=puzzle.solution[step];const promotion=expected?.[4]||"q";try{played=next.move({from,to,promotion});}catch{return;}if(!played)return;
    const uci=played.from+played.to+(played.promotion??"");
    if(uci!==expected){setMessage("Not quite. Look for a forcing move, check, or capture.");setSelected(null);setTargets([]);return;}
    let nextStep=step+1;
    if(nextStep<puzzle.solution.length){const reply=puzzle.solution[nextStep];try{next.move({from:reply.slice(0,2) as Square,to:reply.slice(2,4) as Square,promotion:reply[4]||"q"});nextStep++;}catch{}}
    setFen(next.fen());setStep(nextStep);setSelected(null);setTargets([]);
    if(nextStep>=puzzle.solution.length){setStatus("solved");setMessage("Brilliant! Puzzle solved.");void record();}
    else setMessage("Good move. Find the next move.");
  }
  function choose(sq:Square){
    if(status!=="playing"||!current)return;const piece=current.get(sq);
    if(selected&&targets.includes(sq)){move(selected,sq);return;}
    if(piece&&piece.color===current.turn()){setSelected(sq);setTargets(current.moves({square:sq,verbose:true}).map(m=>m.to));}
    else{setSelected(null);setTargets([]);}
  }
  const hintSquare=puzzle?.solution[step]?.slice(0,2)||"";
  const difficulty=puzzle?(puzzle.rating<1200?"Beginner":puzzle.rating<1700?"Intermediate":puzzle.rating<2100?"Advanced":"Expert"):"";
  const time=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");

  return <div className="space-y-6">
    <div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent-strong)]">Train your calculation</p><h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Chess puzzles</h1><p className="mt-2 text-sm text-[var(--muted)]">One position. Find the strongest continuation. Improve every day.</p></div>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
      <section className="space-y-4">
        <div className="surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--accent-strong)]">Daily challenge</p><h2 className="mt-1 text-lg font-black">Tactical training</h2><p className="mt-1 text-xs text-[var(--muted)]">{difficulty} · Rating {puzzle?.rating??"—"}</p></div><div className="text-right"><p className="text-[10px] text-[var(--muted)]">Your time</p><p className="flex items-center gap-1 text-xl font-black tabular-nums"><Clock3 size={15}/>{time}</p></div></div>
        <div className="mx-auto w-full max-w-[660px]">
          <div className="mb-2 flex justify-between text-xs"><b>{current?.turn()==="w"?"White to move":"Black to move"}</b><span className="text-[var(--muted)]">{puzzle?.themes?.slice(0,3).join(" · ")}</span></div>
          <div className="grid grid-cols-8 overflow-hidden rounded-xl shadow-xl ring-1 ring-black/10">
            {board.flatMap((rank,r)=>rank.map((piece,c)=>{const sq=(files[c]+(8-r)) as Square;const light=(r+c)%2===0;const target=targets.includes(sq);return <button key={sq} onClick={()=>choose(sq)} className={`relative flex aspect-square items-center justify-center ${light?"bg-[#eeeed2]":"bg-[#779656]"} ${selected===sq?"!bg-[#baca44]":""}`}>{c===0&&<span className={`absolute left-1 top-0.5 text-[9px] font-bold ${light?"text-[#779656]":"text-[#eeeed2]"}`}>{8-r}</span>}{piece&&<span className={`relative z-10 text-[clamp(25px,6vw,58px)] leading-none ${piece.color==="w"?"text-white [text-shadow:0_2px_3px_#333]":"text-[#20251f]"}`}>{glyphs[piece.color+piece.type]}</span>}{target&&<span className={piece?"absolute inset-1 rounded-full border-4 border-black/20":"absolute h-1/4 w-1/4 rounded-full bg-black/20"}/>}</button>;}))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>{setHint(true);setMessage("Hint: consider the piece on "+hintSquare+".");}} disabled={status!=="playing"} className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold disabled:opacity-50"><Lightbulb size={15}/> Hint</button><button onClick={()=>{setStatus("failed");setMessage("Solution: "+(puzzle?.solution.join(" · ")||""));}} disabled={status!=="playing"} className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold disabled:opacity-50">Show solution</button><button onClick={()=>void loadPuzzle()} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-extrabold text-white"><RotateCcw size={14}/> Reload daily puzzle</button></div>
          {hint&&status==="playing"&&<p className="rounded-xl bg-[var(--accent-soft)] p-3 text-xs text-[var(--accent-strong)]">Look at the piece on {hintSquare} and calculate forcing moves.</p>}
          {message&&<p role="status" className="rounded-xl bg-[var(--accent-soft)] p-3 text-xs leading-5 text-[var(--accent-strong)]">{message}</p>}
          {status==="solved"&&<div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4"><Check size={20} className="text-emerald-600"/><div><p className="text-sm font-extrabold">Puzzle complete</p><p className="text-xs text-[var(--muted)]">Solved in {time}. Keep your streak alive tomorrow.</p></div></div>}
          {status==="loading"&&<p className="text-xs text-[var(--muted)]">Loading daily puzzle...</p>}
          {status==="error"&&<button onClick={()=>void loadPuzzle()} className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white">Try again</button>}
          <p className="text-[10px] text-[var(--muted)]">Daily puzzle by <a href={puzzle?.sourceUrl||"https://lichess.org/training/daily"} target="_blank" rel="noreferrer" className="font-bold underline">Lichess</a>.</p>
        </div>
      </section>
      <aside className="space-y-4">
        <div className="surface rounded-2xl p-5"><h3 className="flex items-center gap-2 text-sm font-extrabold"><Trophy size={16}/> Your progress</h3><div className="mt-4 grid grid-cols-2 gap-3">{[["Puzzle rating",stats?.puzzle_rating??800],["Solved",stats?.solved_count??0],["Current streak",(stats?.current_streak??0)+" days"],["Best streak",(stats?.best_streak??0)+" days"]].map(([label,value])=><div key={String(label)} className="surface-soft rounded-xl p-3"><p className="text-[10px] text-[var(--muted)]">{label}</p><p className="mt-1 text-2xl font-black">{value}</p></div>)}</div>{!userId&&<p className="mt-3 text-[10px] text-[var(--muted)]">Sign in to save progress. <Link href="/auth" className="font-bold text-[var(--accent-strong)]">Sign in</Link></p>}</div>
        <div className="surface rounded-2xl p-5"><h3 className="text-sm font-extrabold">Recent attempts</h3>{history.length?history.map(a=><div key={a.puzzle_id} className="mt-3 flex justify-between gap-2 text-xs"><span className="truncate text-[var(--muted)]">{a.puzzle_id}</span><span className={a.solved?"font-bold text-emerald-600":"text-[var(--muted)]"}>{a.solved?"Solved":"Tried"} · {a.elapsed_seconds}s</span></div>):<p className="mt-3 text-xs text-[var(--muted)]">Your saved attempts appear here.</p>}</div>
        <div className="surface rounded-2xl p-5"><h3 className="flex items-center gap-2 text-sm font-extrabold"><Flame size={15}/> Puzzle leaderboard</h3>{leaders.length?leaders.map((p,i)=><div key={p.name+i} className="mt-3 flex items-center gap-2 text-xs"><b className="w-4 text-[var(--muted)]">{i+1}</b><span className="min-w-0 flex-1 truncate font-bold">{p.name}</span><span className="font-black">{p.rating}</span></div>):<p className="mt-3 text-xs text-[var(--muted)]">Leaderboard appears when players record results.</p>}</div>
        <Link href="/lessons" className="block rounded-2xl bg-[#202b24] p-4 text-white"><b className="text-sm">Chess Academy</b><p className="mt-1 text-xs text-white/60">Build your skills step by step →</p></Link>
      </aside>
    </div>
  </div>;
}
