import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";

export const metadata = { title: "Sign in — Easy Chess" };

export default function AuthPage() {
  return <div className="py-4 sm:py-8"><Suspense fallback={<div className="py-20 text-center text-sm text-[var(--muted)]">Loading account...</div>}><AuthPanel /></Suspense></div>;
}
