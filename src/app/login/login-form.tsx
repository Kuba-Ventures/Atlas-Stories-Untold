"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const inputCls = "field-input text-white placeholder:text-white/50";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "reset" | "sent">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message === "Email not confirmed" ? "Confirm your email first. Check your inbox for our link." : error.message);
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setMode("sent");
  }

  if (mode === "sent") {
    return (
      <div role="status" className="border-t border-white/30 pt-6">
        <h2 className="font-display text-4xl md:text-5xl">Check your inbox.</h2>
        <p className="mt-5 text-white/70">We sent a sign-in link to {email}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={mode === "password" ? signIn : sendLink} className="border-t border-white/30" aria-busy={busy}>
      <label className="block border-b border-white/30 py-5">
        <span className="eyebrow block text-white/70">Email</span>
        <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </label>
      {mode === "password" && (
        <label className="block border-b border-white/30 py-5">
          <span className="eyebrow block text-white/70">Password</span>
          <input required type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputCls} />
        </label>
      )}
      {error && <p role="alert" className="mt-5 text-sm text-primary">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
        <button type="button" onClick={() => setMode(mode === "password" ? "reset" : "password")} className="eyebrow text-white/60 hover:text-white">
          {mode === "password" ? "Email me a sign-in link instead" : "Use my password"}
        </button>
        <button type="submit" disabled={busy}
          className="group inline-flex items-center gap-3 border-b border-primary pb-2 text-sm font-semibold text-primary disabled:opacity-50">
          {mode === "password" ? (busy ? "Signing in" : "Sign in") : busy ? "Sending" : "Send link"}
          <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
      <p className="mt-6 text-sm text-white/50">
        New here? <a href="/#conversation" className="underline underline-offset-4 hover:text-white">Create an account</a>
      </p>
    </form>
  );
}
