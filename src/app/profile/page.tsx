"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut, Save, ShieldCheck, Trophy, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type PlayerProfile = {
  id: string;
  username: string | null;
  display_name: string;
  bio: string;
  rating: number;
  games_played: number;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      if (!supabase) {
        if (active) { setMessage("Add Supabase environment variables to connect player accounts."); setBusy(false); }
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/auth"); return; }
      const { data, error } = await supabase.from("profiles").select("id,username,display_name,bio,rating,games_played").eq("id", user.id).single();
      if (!active) return;
      setEmail(user.email ?? "");
      if (error) setMessage("Profile table not found. Run supabase/schema.sql in your Supabase SQL Editor.");
      if (data) {
        setProfile(data as PlayerProfile);
        setDisplayName(data.display_name ?? "");
        setUsername(data.username ?? "");
        setBio(data.bio ?? "");
      }
      setBusy(false);
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase || !profile) return;
    setBusy(true);
    setMessage("");
    const cleanUsername = username.trim().toLowerCase().replace(/^@/, "");
    if (cleanUsername && !/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setMessage("Username must be 3–20 characters and use only letters, numbers, or underscores.");
      setBusy(false);
      return;
    }
    const { error } = await supabase.from("profiles").update({
      display_name: displayName.trim(),
      username: cleanUsername || null,
      bio: bio.trim(),
      updated_at: new Date().toISOString(),
    }).eq("id", profile.id);
    setBusy(false);
    setMessage(error ? error.message : "Profile saved successfully.");
    if (!error) setProfile({ ...profile, display_name: displayName.trim(), username: cleanUsername || null, bio: bio.trim() });
  }

  async function signOut() {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (busy && !profile) return <div className="py-24 text-center text-sm text-[var(--muted)]">Loading your player profile...</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-[var(--muted)] hover:text-[var(--foreground)]"><ArrowLeft size={15} /> Back to home</Link>
      <div className="surface overflow-hidden rounded-[26px]">
        <div className="bg-[#202b24] px-6 py-8 text-white sm:px-9">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#a8c497] text-[#203020]"><UserRound size={30} /></div>
            <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b8cdae]">Player profile</p><h1 className="mt-1 text-2xl font-black">{profile?.display_name ?? "Your account"}</h1><p className="mt-1 text-xs text-white/60">{email}</p></div>
          </div>
        </div>
        {profile ? <div className="grid gap-6 p-5 sm:grid-cols-[1fr_220px] sm:p-8">
          <form onSubmit={saveProfile} className="space-y-4">
            <div><h2 className="text-lg font-extrabold">Personal details</h2><p className="mt-1 text-xs text-[var(--muted)]">Your public player identity on Easy Chess.</p></div>
            <label className="block text-xs font-bold">Display name<input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={32} required className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-normal outline-none focus:border-[var(--accent)]" /></label>
            <label className="block text-xs font-bold">Username<input value={username} onChange={e => setUsername(e.target.value)} maxLength={20} placeholder="your_username" className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-normal outline-none focus:border-[var(--accent)]" /><span className="mt-1 block font-normal text-[var(--muted)]">3–20 characters: lowercase letters, numbers, underscores.</span></label>
            <label className="block text-xs font-bold">About you<textarea value={bio} onChange={e => setBio(e.target.value)} maxLength={160} rows={3} placeholder="A little about your chess journey..." className="mt-2 w-full resize-none rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-normal outline-none focus:border-[var(--accent)]" /></label>
            {message && <p role="status" className="rounded-xl bg-[var(--accent-soft)] p-3 text-xs text-[var(--accent-strong)]">{message}</p>}
            <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#78966b] px-5 py-3 text-xs font-extrabold text-white transition hover:bg-[#66875a] disabled:opacity-60"><Save size={15} /> Save profile</button>
          </form>
          <aside className="space-y-3">
            <div className="surface-soft rounded-2xl p-4"><div className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]"><Trophy size={15} /> Current rating</div><p className="mt-2 text-3xl font-black">{profile.rating}</p><p className="mt-1 text-[10px] text-[var(--muted)]">Starting rating</p></div>
            <div className="surface-soft rounded-2xl p-4"><div className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]"><ShieldCheck size={15} /> Games played</div><p className="mt-2 text-3xl font-black">{profile.games_played}</p><p className="mt-1 text-[10px] text-[var(--muted)]">Your chess record</p></div>
            <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] px-4 py-3 text-xs font-bold text-[var(--muted)] transition hover:border-red-500/30 hover:text-red-500"><LogOut size={15} /> Sign out</button>
          </aside>
        </div> : <div className="p-7"><p className="text-sm text-[var(--muted)]">{message || "Your profile is being prepared."}</p><Link href="/auth" className="mt-4 inline-block text-sm font-bold text-[var(--accent-strong)]">Go to sign in</Link></div>}
      </div>
    </div>
  );
}
