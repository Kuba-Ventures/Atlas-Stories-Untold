"use client";

import { useEffect, useState } from "react";
import { FilmPlayer } from "@/components/film-player";

type Status = "queued" | "researching" | "scripting" | "awaiting_review" | "generating" | "ready" | "failed";
type Script = { title: string; logline: string; scenes: { caption: string }[]; closingLine: string };
type State = { status: Status; script: Script | null; clips: { scene: number; url?: string }[] };

const steps: { key: Status[]; label: string }[] = [
  { key: ["queued", "researching"], label: "Researching your company" },
  { key: ["scripting"], label: "Writing your script" },
  { key: ["awaiting_review", "generating"], label: "Filming your scenes" },
  { key: ["ready"], label: "Ready to watch" },
];

export function FilmCard({ id, initial, company, purpose }: { id: string; initial: State; company: string; purpose: string }) {
  const [state, setState] = useState<State>(initial);
  const done = state.status === "ready" || state.status === "failed";

  useEffect(() => {
    if (done) return;
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/requests/${id}`, { cache: "no-store" });
        if (res.ok && !stop) setState(await res.json());
      } catch {}
    };
    tick();
    const t = setInterval(tick, 15000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [id, done]);

  const current = steps.findIndex((s) => s.key.includes(state.status));

  return (
    <article className="border-t border-black/20 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="eyebrow text-primary">{purpose}</p>
          <h2 className="mt-3 font-display text-4xl md:text-6xl">{state.script?.title ?? company}</h2>
          {state.script?.logline && <p className="mt-3 max-w-2xl text-black/70">{state.script.logline}</p>}
        </div>
      </div>

      {state.status === "ready" && state.script ? (
        <div className="mt-8">
          <FilmPlayer clips={state.clips} scenes={state.script.scenes} closingLine={state.script.closingLine} title={state.script.title} />
          <p className="mt-4 max-w-2xl text-sm text-black/60">
            This is a quick preview made from public information and what you shared. The full film is directed by our team, with your
            input at every step.
          </p>
        </div>
      ) : state.status === "failed" ? (
        <p className="mt-8 max-w-xl border border-black/20 p-5 text-black/70">
          We hit a snag making this one. Our team has been notified and will make it by hand. Watch your inbox.
        </p>
      ) : (
        <ol className="mt-8 grid gap-0 border-t border-black/10 md:grid-cols-4" aria-live="polite">
          {steps.map((s, n) => (
            <li key={s.label} className="flex items-center gap-3 border-b border-black/10 py-4 md:border-b-0 md:border-r md:px-4 md:first:pl-0 md:last:border-r-0">
              <span className={`font-mono-ui text-xs ${n < current ? "text-black/40" : n === current ? "text-primary" : "text-black/30"}`}>
                0{n + 1}
              </span>
              <span className={n === current ? "text-black" : "text-black/40"}>
                {s.label}
                {n === current && <span className="ml-1 animate-pulse">…</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      {!done && (
        <p className="mt-5 text-sm text-black/50">
          This usually takes under an hour. You can close this page; your film will be here when you come back.
        </p>
      )}
    </article>
  );
}
