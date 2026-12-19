"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, BookOpen, Brain, ChevronLeft, Crown, GraduationCap, Home,
  Library, MessageCircle, Play, Puzzle, Settings2, Shield, Trophy, Users, X,
} from "lucide-react";

const primary = [
  { label: "Home", href: "/", icon: Home },
  { label: "Play", href: "/play", icon: Play },
  { label: "Online", href: "/play/online", icon: Users },
  { label: "Puzzles", href: "/puzzles", icon: Puzzle },
  { label: "Lessons", href: "/lessons", icon: GraduationCap },
];
const study = [
  { label: "Analysis", href: "/analysis", icon: Activity },
  { label: "Game review", href: "/review", icon: Brain },
  { label: "Openings", href: "/openings", icon: Library },
  { label: "Learn", href: "/learn", icon: BookOpen },
];
const community = [
  { label: "Leaderboards", href: "/leaderboards", icon: Trophy },
  { label: "Friends", href: "/friends", icon: Users },
  { label: "Watch", href: "/watch", icon: Crown },
];

function NavGroup({ title, items, onNavigate }: { title: string; items: typeof primary; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="mb-6">
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">{title}</p>
      <nav className="space-y-1">
        {items.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${active ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]" : "text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"}`}>
              <Icon size={17} strokeWidth={active ? 2.3 : 1.8} />
              <span>{label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function Sidebar({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) {
  return (
    <>
      {mobileOpen && <button aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-[var(--line)] bg-[var(--surface)] px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-9 flex items-center justify-between px-2">
          <Link href="/" onClick={onClose} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#78966b] text-white shadow-sm">
              <Shield size={19} strokeWidth={2.2} />
            </div>
            <div>
              <div className="text-[15px] font-black tracking-[0.13em]">EASY<span className="text-[var(--accent)]">CHESS</span></div>
              <div className="mt-0.5 text-[9px] font-semibold tracking-[0.17em] text-[var(--muted)]">PLAY · LEARN · IMPROVE</div>
            </div>
          </Link>
          <button onClick={onClose} aria-label="Close menu" className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--surface-soft)] lg:hidden"><X size={18} /></button>
        </div>
        <div className="app-scrollbar flex-1 overflow-y-auto px-1">
          <NavGroup title="Play" items={primary} onNavigate={onClose} />
          <NavGroup title="Improve" items={study} onNavigate={onClose} />
          <NavGroup title="Community" items={community} onNavigate={onClose} />
        </div>
        <div className="mt-3 border-t border-[var(--line)] pt-3">
          <Link href="/settings" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]">
            <Settings2 size={17} /> Settings
          </Link>
          <div className="mt-3 rounded-2xl bg-[var(--surface-soft)] p-3.5">
            <div className="mb-1 flex items-center gap-2 text-xs font-bold"><MessageCircle size={14} className="text-[var(--accent)]" /> A better way to play</div>
            <p className="text-[11px] leading-relaxed text-[var(--muted)]">A thoughtful space to enjoy chess and keep getting better.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
