import { OnlineChess } from "@/components/online-chess";

export const metadata = { title: "Play online — Easy Chess", description: "Play live chess with friends or find an online opponent." };

export default function OnlinePlayPage() {
  return <div className="space-y-6"><div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent-strong)]">Play together</p><h1 className="text-3xl font-black tracking-tight sm:text-[38px]">Online multiplayer</h1><p className="mt-2 text-sm text-[var(--muted)]">Create a room, invite a friend, or get matched with another player.</p></div><OnlineChess /></div>;
}
