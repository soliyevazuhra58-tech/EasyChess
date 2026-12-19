"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const supabase = createClient();
    if (!supabase) {
      setMessage("Authentication is not configured yet. Add the Supabase environment variables to enable accounts.");
      return;
    }
    setBusy(true);
    const result = mode === "signup"
      ? await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName.trim() || "Player" },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (mode === "signup" && !result.data.session) {
      setMessage("Account created. Check your email to confirm your address, then sign in.");
      return;
    }
    router.push("/profile");
    router.refresh();
  }

  async function signInWithGoogle() {
    const supabase = createClient();
    if (!supabase) {
      setMessage("Add your Supabase environment variables first.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setBusy(false);
      setMessage(error.message);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] shadow-xl shadow-black/[0.04] md:grid-cols-[.9fr_1.1fr]">
      <div className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-[#202b24] p-9 text-white md:flex">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full border border-white/10" />
        <Link href="/" className="relative text-sm font-black tracking-[.16em]">EASY<span className="text-[#a8c497]">CHESS</span></Link>
        <div className="relative">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#b8cdae]">Your next move</p>
          <h1 className="mt-4 text-4xl font-black leading-tight">A better game begins with you.</h1>
          <p className="mt-4 max-w-xs text-sm leading-6 text-white/60">Save your games, follow your progress, and keep improving with every move.</p>
        </div>
        <p className="relative text-xs text-white/40">Think clearly. Play beautifully.</p>
      </div>
      <div className="p-6 sm:p-10 md:p-12">
        <Link href="/" className="text-xs font-bold tracking-[.15em] text-[var(--accent-strong)] md:hidden">EASY CHESS</Link>
        <p className="mt-7 text-xs font-bold uppercase tracking-[.16em] text-[var(--accent-strong)] md:mt-2">Player account</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight">{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{mode === "signin" ? "Sign in to continue your chess journey." : "Join Easy Chess and start building your profile."}</p>

        {searchParams.get("error") && <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-xs text-red-600">Sign-in could not be completed. Please try again.</p>}

        <button type="button" onClick={signInWithGoogle} disabled={busy || !configured} className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)] disabled:cursor-not-allowed disabled:opacity-50">
          <span className="text-base font-black">G</span> Continue with Google
        </button>
        <div className="my-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]"><span className="h-px flex-1 bg-[var(--line)]" /> or with email <span className="h-px flex-1 bg-[var(--line)]" /></div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && <label className="block text-xs font-bold">Display name<input value={displayName} onChange={e => setDisplayName(e.target.value)} required maxLength={32} placeholder="Your name" className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-normal outline-none transition focus:border-[var(--accent)]" /></label>}
          <label className="block text-xs font-bold">Email address<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-normal outline-none transition focus:border-[var(--accent)]" /></label>
          <label className="block text-xs font-bold">Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} value={password} onChange={e => setPassword(e.target.value)} required placeholder="At least 8 characters" className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-normal outline-none transition focus:border-[var(--accent)]" /></label>
          {message && <p role="status" className="rounded-xl bg-[var(--accent-soft)] p-3 text-xs leading-5 text-[var(--accent-strong)]">{message}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-[#78966b] px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#78966b]/20 transition hover:bg-[#66875a] disabled:opacity-60">{busy ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-xs text-[var(--muted)]">{mode === "signin" ? "New to Easy Chess?" : "Already have an account?"} <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }} className="font-extrabold text-[var(--accent-strong)] hover:underline">{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
        <p className="mt-5 text-center text-[10px] leading-5 text-[var(--muted)]">By continuing, you agree to play fairly and respect other players.</p>
      </div>
    </div>
  );
}
