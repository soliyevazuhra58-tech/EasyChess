"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Menu, Moon, Search, Sun, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function Topbar({ dark, onTheme, onMenu }: { dark: boolean; onTheme: () => void; onMenu: () => void }) {
  const [playerName, setPlayerName] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setPlayerName(data.user?.user_metadata?.display_name || data.user?.email?.split("@")[0] || null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setPlayerName(session?.user.user_metadata?.display_name || session?.user.email?.split("@")[0] || null);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[var(--line)] bg-[var(--surface)]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} aria-label="Open navigation" className="rounded-xl p-2 text-[var(--muted)] hover:bg-[var(--surface-soft)] lg:hidden"><Menu size={20} /></button>
        <div className="hidden items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 sm:flex sm:w-[240px]">
          <Search size={15} className="text-[var(--muted)]" />
          <span className="text-xs text-[var(--muted)]">Search players, games...</span>
          <kbd className="ml-auto rounded border border-[var(--line)] px-1.5 py-0.5 text-[9px] text-[var(--muted)]">⌘ K</kbd>
        </div>
        <span className="text-sm font-bold sm:hidden">Home</span>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title="Toggle theme" className="rounded-xl border border-[var(--line)] p-2.5 text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]">
          {dark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <div aria-label="Notifications" title="Notifications" className="relative rounded-xl border border-[var(--line)] p-2.5 text-[var(--muted)]">
          <Bell size={17} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
        </div>
        <Link href={playerName ? "/profile" : "/auth"} aria-label="Player account" title="Player account" className="ml-1 flex items-center gap-2 rounded-full border border-[var(--line)] p-1 pr-3 transition hover:bg-[var(--surface-soft)]">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)]"><UserRound size={15} /></div>
          <span className="hidden max-w-28 truncate text-xs font-bold sm:block">{playerName ?? "Sign in"}</span>
        </Link>
      </div>
    </header>
  );
}
