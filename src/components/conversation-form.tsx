"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const inputCls =
  "field-input text-white placeholder:text-white/50";

export function ConversationForm({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [story, setStory] = useState({ name: "", building: "", thought: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  function goTo(next: 1 | 2 | 3) {
    setStep(next);
    setError(null);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function submitStory(e: React.FormEvent) {
    e.preventDefault();
    if (signedIn) {
      const q = new URLSearchParams({ name: story.name, building: story.building, story: story.thought });
      router.push(`/start?${q.toString()}`);
      return;
    }
    goTo(2);
  }

  async function submitAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm?next=/start`,
        data: { full_name: story.name, building: story.building, story: story.thought },
      },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      router.push("/start");
      router.refresh();
      return;
    }
    goTo(3);
  }

  return (
    <div className="border-t border-white/30">
      {step === 1 && (
        <form onSubmit={submitStory}>
          <p className="eyebrow pt-6 text-white/60">Step 1 of 2 / Your story</p>
          <h3 ref={headingRef} tabIndex={-1} className="mt-4 font-display text-4xl outline-none md:text-5xl">
            What’s your starting point?
          </h3>
          <label className="block border-b border-white/30 py-5">
            <span className="eyebrow block text-white/70">Your name</span>
            <input required maxLength={200} autoComplete="name" value={story.name}
              onChange={(e) => setStory({ ...story, name: e.target.value })}
              placeholder="The person behind the build" className={inputCls} />
          </label>
          <label className="block border-b border-white/30 py-5">
            <span className="eyebrow block text-white/70">What are you building?</span>
            <input required maxLength={500} value={story.building}
              onChange={(e) => setStory({ ...story, building: e.target.value })}
              placeholder="A sentence is enough" className={inputCls} />
          </label>
          <label className="block border-b border-white/30 py-5">
            <span className="eyebrow block text-white/70">The thought you want people to feel</span>
            <textarea required maxLength={5000} rows={3} value={story.thought}
              onChange={(e) => setStory({ ...story, thought: e.target.value })}
              placeholder="Tell us the why beneath the what" className={`${inputCls} resize-none`} />
          </label>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
            <button type="submit" className="group inline-flex items-center gap-3 border-b border-primary pb-2 text-sm font-semibold text-primary">
              {signedIn ? "Next: details for your film" : "Next: create your account"}
              <ArrowUpRight size={16} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden />
            </button>
            {!signedIn && (
              <p className="max-w-xs text-sm text-white/60">
                Every new account gets a free preview film made from what you share.
              </p>
            )}
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={submitAccount} aria-busy={busy}>
          <p className="eyebrow pt-6 text-white/60">Step 2 of 2 / Your account</p>
          <h3 ref={headingRef} tabIndex={-1} className="mt-4 font-display text-4xl outline-none md:text-5xl">
            Where should we send your film?
          </h3>
          <label className="block border-b border-white/30 py-5">
            <span className="eyebrow block text-white/70">Email</span>
            <input required type="email" autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className={inputCls} />
          </label>
          <label className="block border-b border-white/30 py-5">
            <span className="eyebrow block text-white/70">Create a password</span>
            <input required type="password" minLength={8} autoComplete="new-password" value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className={inputCls} />
          </label>
          {error && <p role="alert" className="mt-5 text-sm text-primary">{error}</p>}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
            <button type="button" onClick={() => goTo(1)} className="eyebrow text-white/60 hover:text-white">
              Back
            </button>
            <button type="submit" disabled={busy}
              className="group inline-flex items-center gap-3 border-b border-primary pb-2 text-sm font-semibold text-primary disabled:cursor-wait disabled:opacity-50">
              {busy ? "Creating your account" : "Create account"}
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          <p className="mt-6 text-sm text-white/50">
            Already have an account? <a href="/login?next=/start" className="underline underline-offset-4 hover:text-white">Sign in</a>
          </p>
        </form>
      )}

      {step === 3 && (
        <div role="status">
          <p className="eyebrow pt-6 text-white/60">Almost there</p>
          <h3 ref={headingRef} tabIndex={-1} className="mt-4 font-display text-4xl outline-none md:text-5xl">
            Check your inbox.
          </h3>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
            We sent a confirmation link to <span className="text-white">{email}</span>. Open it to confirm your account, then you can tell us
            a bit more and we&apos;ll start your preview film.
          </p>
        </div>
      )}
    </div>
  );
}
