"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname.startsWith("/game")) {
    return <div className="game-room min-h-screen bg-[#171b18] text-[#f3f5ef]">{children}</div>;
  }

  return (
    <div className={dark ? "dark min-h-screen" : "min-h-screen"}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        <div className="min-h-screen transition-[padding] duration-300 lg:pl-[252px]">
          <Topbar dark={dark} onTheme={() => setDark((value) => !value)} onMenu={() => setMobileOpen(true)} />
          <main className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-8">
            {children}
          </main>
          <footer className="mx-auto max-w-[1600px] px-6 pb-6 text-center text-xs text-[var(--muted)]">
            EASY CHESS <span className="px-1.5">·</span> Think clearly. Play beautifully.
          </footer>
        </div>
      </div>
    </div>
  );
}
