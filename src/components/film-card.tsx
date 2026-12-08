"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, MapPin, X } from "lucide-react";
import { FilmPlayer, formatTime, type PlayerHandle } from "@/components/film-player";

type Status =
  | "queued"
  | "researching"
  | "scripting"
  | "awaiting_review"
  | "generating"
  | "ready"
  | "in_production"
  | "approved"
  | "failed";
type Script = { title: string; logline: string; scenes: { caption: string }[]; closingLine: string };
type Version = {
  id: string;
  version_number: number;
  source: "ai" | "studio";
  clips: { scene: number; url?: string }[];
  video_url: string | null;
  studio_note: string | null;
  created_at: string;
};
type Feedback = { id: string; version_id: string; kind: "note" | "comment" | "approval"; at_seconds: number | null; body: string | null; created_at: string };
export type CardState = {
  status: Status;
  script: Script | null;
  next_due_at: string | null;
  turnaround_days: number;
  versions: Version[];
  feedback: Feedback[];
};

const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const prepSteps: { key: Status[]; label: string }[] = [
  { key: ["queued", "researching"], label: "Researching your company" },
  { key: ["scripting"], label: "Writing your script" },
  { key: ["awaiting_review", "generating"], label: "Filming your scenes" },
  { key: ["ready"], label: "Ready to review" },
];

export function FilmCard({ id, initial, company, purpose }: { id: string; initial: CardState; company: string; purpose: string }) {
  const [state, setState] = useState<CardState>(initial);
  const preparing = ["queued", "researching", "scripting", "awaiting_review", "generating"].includes(state.status);

  async function reload() {
    const res = await fetch(`/api/requests/${id}`, { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }

  useEffect(() => {
    if (!preparing) return;
    const t = setInterval(reload, 15000);
    reload();
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, preparing]);

  const latest = state.versions.at(-1);
  const [viewing, setViewing] = useState<string | null>(null);
  const shown = state.versions.find((v) => v.id === viewing) ?? latest;

  return (
    <article className="border-t border-black/20 py-10">
      <p className="eyebrow text-primary">{purpose}</p>
      <h2 className="mt-3 font-display text-4xl md:text-6xl">{state.script?.title ?? company}</h2>
      {state.script?.logline && <p className="mt-3 max-w-2xl text-black/70">{state.script.logline}</p>}

      {!preparing && state.status !== "failed" && <Timeline state={state} />}

      {preparing && (
        <>
          <ol className="mt-8 grid border-t border-black/10 md:grid-cols-4" aria-live="polite">
            {prepSteps.map((s, n) => {
              const current = prepSteps.findIndex((p) => p.key.includes(state.status));
              return (
                <li key={s.label} className="flex items-center gap-3 border-b border-black/10 py-4 md:border-b-0 md:border-r md:px-4 md:first:pl-0 md:last:border-r-0">
                  <span className={`font-mono-ui text-xs ${n === current ? "text-primary" : "text-black/40"}`}>0{n + 1}</span>
                  <span className={n === current ? "text-black" : "text-black/40"}>
                    {s.label}
                    {n === current && <span className="ml-1 animate-pulse">…</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-sm text-black/50">
            Your first version usually arrives within the hour. You can close this page; it will be here when you come back.
          </p>
        </>
      )}

      {state.status === "failed" && state.versions.length === 0 && (
        <p className="mt-8 max-w-xl border border-black/20 p-5 text-black/70">
          We hit a snag making your first version. Our team has it and will make it by hand. Check back here soon.
        </p>
      )}

      {shown && !preparing && (
        <VersionReview
          key={shown.id}
          requestId={id}
          version={shown}
          isLatest={shown.id === latest?.id}
          state={state}
          onSent={reload}
        />
      )}

      {state.versions.length > 1 && (
        <div className="mt-10">
          <p className="eyebrow text-black/50">All versions</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {state.versions.map((v) => (
              <button
                key={v.id}
                onClick={() => setViewing(v.id)}
                className={`border px-3 py-2 text-sm ${v.id === shown?.id ? "border-black bg-black text-white" : "border-black/20 hover:border-black"}`}
              >
                Version {v.version_number} · {short.format(new Date(v.created_at))}
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function Timeline({ state }: { state: CardState }) {
  const items: { label: string; sub: string; state: "done" | "current" | "next" }[] = [];
  for (const v of state.versions) {
    const fb = state.feedback.filter((f) => f.version_id === v.id);
    const approved = fb.some((f) => f.kind === "approval");
    items.push({
      label: `Version ${v.version_number}`,
      sub: `${v.source === "ai" ? "Preview" : "Studio cut"} · ${short.format(new Date(v.created_at))}`,
      state: "done",
    });
    if (fb.length) {
      items.push({
        label: approved ? "Approved" : "Your feedback",
        sub: short.format(new Date(fb[fb.length - 1].created_at)),
        state: "done",
      });
    }
  }
  if (state.status === "ready") {
    items.push({ label: "Your review", sub: "Waiting on you", state: "current" });
  } else if (state.status === "in_production") {
    items.push({
      label: `Version ${state.versions.length + 1}`,
      sub: state.next_due_at ? `In production · due ${day.format(new Date(state.next_due_at))}` : "In production",
      state: "current",
    });
  }
  return (
    <ol className="mt-8 flex flex-wrap border-t border-black/10" aria-label="Project stages">
      {items.map((it, n) => (
        <li key={n} className="min-w-[140px] flex-1 border-b border-black/10 py-4 pr-4 md:border-b-0">
          <span className={`flex items-center gap-2 text-sm ${it.state === "current" ? "text-primary" : "text-black"}`}>
            {it.state === "done" ? <Check size={14} strokeWidth={1.5} aria-hidden /> : <span className="h-2 w-2 animate-pulse bg-primary" aria-hidden />}
            {it.label}
          </span>
          <span className="mt-1 block font-mono-ui text-xs text-black/50">{it.sub}</span>
        </li>
      ))}
    </ol>
  );
}

function VersionReview({
  requestId,
  version,
  isLatest,
  state,
  onSent,
}: {
  requestId: string;
  version: Version;
  isLatest: boolean;
  state: CardState;
  onSent: () => Promise<void>;
}) {
  const player = useRef<PlayerHandle>(null);
  const [now, setNow] = useState(0);
  const [drafts, setDrafts] = useState<{ at: number; body: string }[]>([]);
  const [noteText, setNoteText] = useState("");
  const [pinAt, setPinAt] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState<null | "send" | "approve">(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmApprove, setConfirmApprove] = useState(false);

  const saved = state.feedback.filter((f) => f.version_id === version.id);
  const open = isLatest && state.status === "ready";
  const notes = [...saved.filter((f) => f.kind === "note").map((f) => ({ at: f.at_seconds ?? 0, body: f.body ?? "", saved: true })), ...drafts.map((d) => ({ ...d, saved: false }))].sort((a, b) => a.at - b.at);

  function startNote() {
    player.current?.pause();
    setPinAt(now);
  }
  function addNote() {
    if (pinAt === null || !noteText.trim()) return;
    setDrafts([...drafts, { at: pinAt, body: noteText.trim() }]);
    setNoteText("");
    setPinAt(null);
  }

  async function send(approve: boolean) {
    setError(null);
    if (!approve && drafts.length === 0 && !comment.trim()) {
      setError("Add a note or a comment first, or approve this version.");
      return;
    }
    setBusy(approve ? "approve" : "send");
    const res = await fetch(`/api/requests/${requestId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ versionId: version.id, notes: drafts, comment, approve }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(json.error ?? "Something went wrong. Please try again.");
      return;
    }
    setDrafts([]);
    setComment("");
    setConfirmApprove(false);
    await onSent();
  }

  const overall = saved.find((f) => f.kind === "comment");
  const approved = saved.some((f) => f.kind === "approval");

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <p className="eyebrow">
            Version {version.version_number} <span className="text-black/50">· {version.source === "ai" ? "AI preview" : "Studio cut"}</span>
          </p>
          {approved && <p className="eyebrow text-primary">Approved as final</p>}
        </div>
        <FilmPlayer
          ref={player}
          title={`Version ${version.version_number}`}
          src={version.video_url}
          clips={version.clips}
          captions={version.source === "ai" ? state.script?.scenes.map((s) => s.caption) : []}
          closingLine={version.source === "ai" ? state.script?.closingLine : undefined}
          markers={notes.map((n) => n.at)}
          onTime={setNow}
        />
        {version.studio_note && (
          <div className="mt-5 border-l-2 border-primary pl-4">
            <p className="eyebrow text-black/50">From the studio</p>
            <p className="mt-2 whitespace-pre-wrap leading-relaxed">{version.studio_note}</p>
          </div>
        )}
        {version.source === "ai" && (
          <p className="mt-4 text-sm text-black/60">
            This first version is a quick preview made from public information and what you shared. Tell us what to change and our team
            takes it from here.
          </p>
        )}
      </div>

      <div>
        <p className="eyebrow text-black/50">{open ? "Your notes" : "Notes on this version"}</p>

        {open && (
          <div className="mt-3">
            {pinAt === null ? (
              <button onClick={startNote} className="inline-flex items-center gap-2 border border-black/30 px-3 py-2 text-sm hover:border-black">
                <MapPin size={14} strokeWidth={1.5} aria-hidden /> Add a note at {formatTime(now)}
              </button>
            ) : (
              <div className="border border-black/30 p-3">
                <p className="font-mono-ui text-xs text-primary">At {formatTime(pinAt)}</p>
                <textarea
                  autoFocus
                  rows={2}
                  maxLength={2000}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="What should change here?"
                  className="field-input mt-1 resize-none text-base text-black placeholder:text-black/40"
                />
                <div className="mt-2 flex gap-4">
                  <button onClick={addNote} className="text-sm font-semibold text-primary">Add note</button>
                  <button onClick={() => setPinAt(null)} className="text-sm text-black/60">Cancel</button>
                </div>
              </div>
            )}
          </div>
        )}

        <ul className="mt-4 divide-y divide-black/10 border-y border-black/10">
          {notes.length === 0 && <li className="py-4 text-sm text-black/50">{open ? "Pause the film where you want a change, then add a note." : "No notes on this version."}</li>}
          {notes.map((n, k) => (
            <li key={k} className="flex items-start gap-3 py-3">
              <button onClick={() => player.current?.seek(n.at)} className="font-mono-ui text-xs text-primary underline-offset-4 hover:underline">
                {formatTime(n.at)}
              </button>
              <p className="flex-1 text-sm leading-relaxed">{n.body}</p>
              {!n.saved && (
                <button aria-label="Remove note" onClick={() => setDrafts(drafts.filter((d) => !(d.at === n.at && d.body === n.body)))} className="text-black/40 hover:text-black">
                  <X size={14} aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>

        {open ? (
          <>
            <label className="mt-6 block">
              <span className="eyebrow block text-black/50">Overall thoughts</span>
              <textarea
                rows={4}
                maxLength={5000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="The tone, the pacing, what's missing, what you love"
                className="field-input resize-none border-b border-black/20 pb-2 text-base text-black placeholder:text-black/40"
              />
            </label>
            {error && <p role="alert" className="mt-4 text-sm text-primary">{error}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <button onClick={() => send(false)} disabled={Boolean(busy)}
                className="group inline-flex items-center gap-2 border-b border-primary pb-1 text-sm font-semibold text-primary disabled:opacity-50">
                {busy === "send" ? "Sending" : "Send feedback"}
                <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden />
              </button>
              {confirmApprove ? (
                <span className="flex items-center gap-3 text-sm">
                  Approve version {version.version_number} as final?
                  <button onClick={() => send(true)} disabled={Boolean(busy)} className="font-semibold underline underline-offset-4">
                    {busy === "approve" ? "Approving" : "Yes, approve"}
                  </button>
                  <button onClick={() => setConfirmApprove(false)} className="text-black/60">Not yet</button>
                </span>
              ) : (
                <button onClick={() => setConfirmApprove(true)} className="inline-flex items-center gap-2 text-sm text-black/70 hover:text-black">
                  <Check size={15} strokeWidth={1.5} aria-hidden /> Approve as final
                </button>
              )}
            </div>
            <p className="mt-4 text-xs text-black/50">
              After you send feedback, we&apos;ll have the next version here within {state.turnaround_days} business days.
            </p>
          </>
        ) : (
          overall && (
            <div className="mt-6">
              <p className="eyebrow text-black/50">Overall thoughts</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{overall.body}</p>
            </div>
          )
        )}

        {isLatest && state.status === "in_production" && (
          <p className="mt-6 border border-black/15 p-4 text-sm">
            Thanks. We&apos;re working on version {state.versions.length + 1}
            {state.next_due_at ? (
              <>
                {" "}and it&apos;ll be here by <strong>{day.format(new Date(state.next_due_at))}</strong>.
              </>
            ) : (
              "."
            )}
          </p>
        )}
      </div>
    </div>
  );
}
