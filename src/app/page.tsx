import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Brain, Clock3, Crown, Flame, Play, Puzzle, Sparkles, Swords, Trophy } from "lucide-react";

const modes = [
  { title: "Play online", detail: "Challenge players around the world", icon: Swords, href: "/play", tone: "bg-[#eaf1e6] text-[#66875a]" },
  { title: "Play computer", detail: "Practice against an engine", icon: Brain, href: "/play/computer", tone: "bg-[#f1eddf] text-[#a58b4e]" },
  { title: "Solve puzzles", detail: "Sharpen your tactical vision", icon: Puzzle, href: "/puzzles", tone: "bg-[#e9edf5] text-[#7188ad]" },
  { title: "Learn chess", detail: "Build skills one lesson at a time", icon: BookOpen, href: "/lessons", tone: "bg-[#f3eaf0] text-[#a57997]" },
];

function MiniBoard() {
  const pieces = ["♜","","♝","♛","♚","♝","","♜","♟","♟","♟","","♟","♟","♟","♟","","♞","","♟","","♞","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","♙","♙","♙","♙","","♙","♙","♙","♖","","♗","♕","♔","♗","","♖"];
  return (
    <div className="grid aspect-square w-full grid-cols-8 overflow-hidden rounded-xl shadow-lg ring-1 ring-black/5">
      {Array.from({ length: 64 }, (_, i) => {
        const row = Math.floor(i / 8), col = i % 8;
        const piece = pieces[i] ?? "";
        return <div key={i} className={`flex items-center justify-center ${(row + col) % 2 === 0 ? "bg-[#eeeed2]" : "bg-[#769656]"}`}>
          <span className={`select-none text-[clamp(17px,3.1vw,34px)] leading-none ${piece && "drop-shadow-[0_1px_1px_rgba(0,0,0,.25)]"} ${"♙♖♘♗♕♔".includes(piece) ? "text-white [text-shadow:0_1px_2px_#333]" : "text-[#20251f]"}`}>{piece}</span>
        </div>;
      })}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-strong)]"><Sparkles size={13} /> Your chess space</p>
          <h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Good morning, <span className="text-[var(--accent-strong)]">Player.</span></h1>
          <p className="mt-2 text-sm text-[var(--muted)]">Every great game starts with a single move.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)]"><span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> Welcome to Easy Chess</div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.85fr)]">
        <div className="relative overflow-hidden rounded-[26px] bg-[#202b24] p-5 text-white sm:p-7">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10" />
          <div className="relative grid items-center gap-7 md:grid-cols-[1fr_minmax(210px, .82fr)]">
            <div className="max-w-md py-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#c6d9bb]"><Flame size={12} /> Make your next move</span>
              <h2 className="mt-5 text-3xl font-black leading-[1.12] tracking-tight sm:text-[42px]">Your next great game is waiting.</h2>
              <p className="mt-3 max-w-sm text-sm leading-6 text-white/65">Play at your pace, explore new ideas, and enjoy the beautiful game of chess.</p>
              <Link href="/play" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#a8c497] px-5 py-3 text-sm font-extrabold text-[#1d2a1e] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#bad3aa]">Find a game <ArrowRight size={16} /></Link>
            </div>
            <div className="mx-auto w-full max-w-[300px] md:max-w-none"><MiniBoard /></div>
          </div>
        </div>

        <div className="surface flex flex-col justify-between rounded-[26px] p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between">
              <div><p className="text-xs font-bold text-[var(--muted)]">YOUR PROGRESS</p><h3 className="mt-1 text-lg font-extrabold">A fresh start</h3></div>
              <div className="rounded-xl bg-[var(--accent-soft)] p-2.5 text-[var(--accent-strong)]"><Trophy size={19} /></div>
            </div>
            <p className="mt-5 text-sm leading-6 text-[var(--muted)]">Sign in when accounts are enabled to track your rating, game history, and learning journey.</p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="surface-soft rounded-2xl p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Games played</p><p className="mt-1 text-2xl font-black">—</p></div>
            <div className="surface-soft rounded-2xl p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Current rating</p><p className="mt-1 text-2xl font-black">—</p></div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--muted)]">Choose your path</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">What would you like to do?</h2></div>
          <span className="hidden text-xs text-[var(--muted)] sm:block">Explore Easy Chess</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {modes.map(({ title, detail, icon: Icon, href, tone }) => (
            <Link key={title} href={href} className="surface group rounded-2xl p-4 transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/[0.04]">
              <div className="flex items-start justify-between"><div className={`rounded-xl p-3 ${tone}`}><Icon size={20} /></div><ArrowUpRight size={16} className="text-[var(--muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></div>
              <h3 className="mt-5 text-sm font-extrabold">{title}</h3><p className="mt-1 text-xs leading-5 text-[var(--muted)]">{detail}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface flex items-center gap-4 rounded-2xl p-5">
          <div className="rounded-xl bg-[#f1eddf] p-3 text-[#a58b4e]"><Clock3 size={21} /></div>
          <div className="min-w-0 flex-1"><p className="text-sm font-extrabold">Play at your own pace</p><p className="mt-1 text-xs text-[var(--muted)]">Bullet, blitz, rapid, or classical time controls.</p></div>
          <Link href="/play" aria-label="Explore time controls" className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-soft)]"><ArrowRight size={17} /></Link>
        </div>
        <div className="surface flex items-center gap-4 rounded-2xl p-5">
          <div className="rounded-xl bg-[#e9edf5] p-3 text-[#7188ad]"><Crown size={21} /></div>
          <div className="min-w-0 flex-1"><p className="text-sm font-extrabold">Learn from every game</p><p className="mt-1 text-xs text-[var(--muted)]">Review your moves and discover better ideas.</p></div>
          <Link href="/analysis" aria-label="Explore analysis" className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-soft)]"><ArrowRight size={17} /></Link>
        </div>
      </section>
    </div>
  );
}
