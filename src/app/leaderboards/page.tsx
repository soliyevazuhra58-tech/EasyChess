"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Crown, RefreshCw, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Player = { id:string; username:string|null; display_name:string; rating:number; games_played:number };

export default function LeaderboardsPage() {
  const [players,setPlayers]=useState<Player[]>([]);
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState("");
  const [sort,setSort]=useState<"rating"|"games_played">("rating");
  async function load(){
    setLoading(true);setMessage("");
    const supabase=createClient();
    if(!supabase){setMessage("Connect Supabase to load the live player leaderboard.");setLoading(false);return;}
    const {data,error}=await supabase.from("profiles").select("id,username,display_name,rating,games_played").order(sort,{ascending:false}).limit(100);
    if(error)setMessage("Leaderboard is unavailable. Run supabase/schema.sql and check your Supabase connection.");
    else setPlayers((data??[]) as Player[]);
    setLoading(false);
  }
  useEffect(()=>{void load();},[sort]);
  return <div className="mx-auto max-w-5xl space-y-6"><header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent-strong)]"><Trophy size={14}/> Community</p><h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Leaderboard</h1><p className="mt-2 text-sm text-[var(--muted)]">See how Easy Chess players rank across the community.</p></div><button onClick={()=>void load()} className="inline-flex w-fit items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-bold"><RefreshCw size={14}/> Refresh</button></header>
    <section className="surface overflow-hidden rounded-2xl"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] p-4"><div><h2 className="font-extrabold">Top players</h2><p className="mt-1 text-xs text-[var(--muted)]">Top 100 public profiles</p></div><div className="flex rounded-xl bg-[var(--surface-soft)] p-1"><button onClick={()=>setSort("rating")} className={`rounded-lg px-3 py-2 text-xs font-bold ${sort==="rating"?"bg-[var(--surface)] shadow-sm":"text-[var(--muted)]"}`}>Rating</button><button onClick={()=>setSort("games_played")} className={`rounded-lg px-3 py-2 text-xs font-bold ${sort==="games_played"?"bg-[var(--surface)] shadow-sm":"text-[var(--muted)]"}`}>Games</button></div></div>
    {loading?<div className="p-12 text-center text-sm text-[var(--muted)]">Loading leaderboard…</div>:message?<div className="p-8 text-center"><p className="text-sm text-[var(--muted)]">{message}</p><Link href="/auth" className="mt-3 inline-block text-xs font-bold text-[var(--accent-strong)]">Sign in</Link></div>:players.length===0?<div className="p-12 text-center text-sm text-[var(--muted)]">No players yet. Be the first to join.</div>:<div className="divide-y divide-[var(--line)]">{players.map((player,index)=><div key={player.id} className="grid grid-cols-[36px_minmax(0,1fr)_80px_80px] items-center gap-3 px-4 py-3 sm:grid-cols-[48px_minmax(0,1fr)_110px_110px]"><div className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black ${index===0?"bg-amber-400/20 text-amber-600":index===1?"bg-slate-400/20 text-slate-500":index===2?"bg-orange-500/15 text-orange-600":"bg-[var(--surface-soft)] text-[var(--muted)]"}`}>{index<3?<Crown size={15}/>:index+1}</div><div className="min-w-0"><p className="truncate text-sm font-extrabold">{player.display_name||"Player"}</p><p className="truncate text-[10px] text-[var(--muted)]">{player.username?("@"+player.username):"Easy Chess player"}</p></div><div className="text-right"><p className="text-sm font-black tabular-nums">{player.rating}</p><p className="text-[10px] text-[var(--muted)]">Rating</p></div><div className="text-right"><p className="text-sm font-bold tabular-nums">{player.games_played}</p><p className="text-[10px] text-[var(--muted)]">Games</p></div></div>)}</div>}</section>
    <p className="text-[11px] leading-5 text-[var(--muted)]">This first leaderboard reads the rating and games-played fields from public player profiles. Ratings are not yet updated by verified rated-game results; competitive rankings will be enabled after server-side game validation and rating updates are implemented.</p>
  </div>;
}
