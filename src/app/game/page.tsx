import Link from "next/link";
import { ArrowLeft, Crown } from "lucide-react";
import { ChessGame } from "@/components/chess-game";

export default async function GamePage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const params = await searchParams;
  const initialMode = params.mode === "local" ? "local" : "computer";

  return (
    <main className="min-h-screen bg-[#171b18] px-3 pb-8 pt-4 text-[#f3f5ef] sm:px-6 sm:pt-6">
      <div className="mx-auto mb-6 flex w-full max-w-[1160px] items-center justify-between">
        <Link href="/play" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-bold text-white/75 transition hover:bg-white/10 hover:text-white">
          <ArrowLeft size={16} /> <span>Back to Play</span>
        </Link>
        <Link href="/" className="flex items-center gap-2 text-sm font-black tracking-[0.14em] text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#a8c497] text-[#172019]"><Crown size={18} /></span>
          EASY CHESS
        </Link>
        <span className="hidden rounded-full border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-white/45 sm:inline">Live game room</span>
      </div>
      <ChessGame initialMode={initialMode} />
      <p className="mx-auto mt-8 max-w-[1160px] text-center text-[10px] tracking-wide text-white/30">EASY CHESS · THINK CLEARLY. PLAY BEAUTIFULLY.</p>
    </main>
  );
}
