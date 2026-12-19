import Link from "next/link";
import { ArrowRight, Bot, Users, Globe2, Clock3, ChevronLeft } from "lucide-react";

const choices = [
  { title: "Play vs computer", detail: "Train against Stockfish. Choose your side and time control inside the game.", href: "/game?mode=computer", icon: Bot, tag: "STOCKFISH ENGINE" },
  { title: "Play locally", detail: "Play over the board with a friend on the same device.", href: "/game?mode=local", icon: Users, tag: "TWO PLAYERS" },
  { title: "Play online", detail: "Create a private room and invite a friend to play online.", href: "/play/online", icon: Globe2, tag: "ONLINE MULTIPLAYER" },
];

export default function PlayPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-[var(--muted)] transition hover:text-[var(--foreground)]"><ChevronLeft size={15} /> Home</Link>
      <section className="overflow-hidden rounded-[28px] bg-[#202b24] px-6 py-9 text-white sm:px-10 sm:py-12">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#b8d0aa]">Choose your game</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-black tracking-tight sm:text-5xl">Every move starts here.</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">Choose an opponent and enter a dedicated game room with a full-size board, real Staunton pieces, smooth movement and game controls.</p>
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        {choices.map(({ title, detail, href, icon: Icon, tag }) => (
          <Link key={href} href={href} className="group surface flex min-h-[230px] flex-col rounded-2xl p-5 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5">
            <div className="flex items-center justify-between">
              <span className="rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--accent-strong)]"><Icon size={22} /></span>
              <ArrowRight size={18} className="text-[var(--muted)] transition group-hover:translate-x-1 group-hover:text-[var(--accent-strong)]" />
            </div>
            <span className="mt-6 text-[9px] font-extrabold tracking-[0.17em] text-[var(--accent-strong)]">{tag}</span>
            <h2 className="mt-2 text-lg font-black">{title}</h2>
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{detail}</p>
          </Link>
        ))}
      </section>
      <div className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-xs text-[var(--muted)]">
        <Clock3 size={18} className="shrink-0 text-[var(--accent-strong)]" />
        <p>Bullet, Blitz, Rapid and Classical clocks can be selected inside the game room.</p>
      </div>
    </div>
  );
}
