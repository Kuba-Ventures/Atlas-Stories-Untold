import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { createServiceClient, getUser, isAdmin } from "@/lib/supabase/server";
import { dbFeedback, dbList, dbVersions, PURPOSE_LABELS, type RequestStatus, type VideoRequest } from "@/lib/pipeline";
import { AdminActions, DueDateEditor, NewVersionForm } from "./admin-actions";

export const metadata = { title: "Studio admin | Atlas Studios" };

const pt = { timeZone: "America/Los_Angeles" } as const;
const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", ...pt });
const dayFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", ...pt });

const STATUS_LABEL: Record<RequestStatus, string> = {
  queued: "Queued",
  researching: "Researching",
  scripting: "Writing script",
  awaiting_review: "Needs you",
  generating: "Filming preview",
  ready: "Waiting on founder",
  in_production: "Your turn: new version",
  approved: "Approved",
  failed: "Failed",
};

function mmss(s: number) {
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
}

export default async function AdminPage() {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) notFound();
  const rows = await dbList();
  const ids = rows.map((r) => r.id);
  const [versions, feedback] = await Promise.all([dbVersions(ids), dbFeedback(ids)]);

  const uploads = createServiceClient().storage.from("uploads");
  const uploadLinks = new Map<string, string>();
  for (const r of rows) {
    if (r.upload_url?.startsWith("uploads/")) {
      const { data } = await uploads.createSignedUrl(r.upload_url.slice("uploads/".length), 60 * 60 * 24);
      if (data) uploadLinks.set(r.id, data.signedUrl);
    }
  }

  const yourTurn = rows
    .filter((r) => r.status === "in_production" || r.status === "awaiting_review" || r.status === "failed")
    .sort((a, b) => (a.next_due_at ?? "9").localeCompare(b.next_due_at ?? "9"));
  const rest = rows.filter((r) => !yourTurn.includes(r));

  const renderRow = (r: VideoRequest) => {
    const vs = versions.filter((v) => v.request_id === r.id);
    const fb = feedback.filter((f) => f.request_id === r.id);
    const overdue = r.status === "in_production" && r.next_due_at && new Date(r.next_due_at) < new Date();
    return (
      <details key={r.id} className="group border-b border-black/20 py-6" open={r.status === "in_production"}>
        <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-4">
          <span>
            <span className="font-display text-3xl">{r.company_name}</span>
            <span className="ml-3 text-black/60">
              {r.founder_name}
              {r.email ? ` · ${r.email}` : ""}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-4">
            <span className="eyebrow text-black/50">{PURPOSE_LABELS[r.purpose]}</span>
            <span className="eyebrow text-black/50">{vs.length} version{vs.length === 1 ? "" : "s"}</span>
            <span className={`eyebrow ${r.status === "in_production" || r.status === "failed" ? "text-primary" : "text-black/70"}`}>
              {STATUS_LABEL[r.status]}
            </span>
            {r.status === "in_production" && r.next_due_at && (
              <span className={`eyebrow ${overdue ? "bg-primary px-2 py-1 text-white" : "text-black"}`}>
                {overdue ? "Overdue · " : "Due "}
                {dayFmt.format(new Date(r.next_due_at))}
              </span>
            )}
          </span>
        </summary>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="eyebrow text-black/50">Versions and feedback</p>
            {vs.length === 0 && <p className="mt-3 text-sm text-black/60">No versions yet.</p>}
            <ol className="mt-3 space-y-5">
              {vs.map((v) => {
                const vf = fb.filter((f) => f.version_id === v.id);
                return (
                  <li key={v.id} className="border border-black/15 p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold">
                        Version {v.version_number}{" "}
                        <span className="font-normal text-black/60">· {v.source === "ai" ? "AI preview" : "Studio cut"}</span>
                      </span>
                      <span className="eyebrow text-black/50">{fmt.format(new Date(v.created_at))}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-sm">
                      {v.video_url ? (
                        <a href={v.video_url} target="_blank" rel="noreferrer" className="underline underline-offset-4">Watch</a>
                      ) : (
                        v.clips.map((c) => (
                          <a key={c.scene} href={c.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                            Scene {c.scene + 1}
                          </a>
                        ))
                      )}
                    </div>
                    {v.studio_note && <p className="mt-2 text-sm text-black/70">Your note: {v.studio_note}</p>}
                    {vf.length > 0 && (
                      <ul className="mt-3 space-y-2 border-t border-black/10 pt-3 text-sm">
                        {vf.map((f) => (
                          <li key={f.id}>
                            {f.kind === "note" && (
                              <>
                                <span className="font-mono-ui text-xs text-primary">{mmss(f.at_seconds ?? 0)}</span> {f.body}
                              </>
                            )}
                            {f.kind === "comment" && (
                              <>
                                <span className="eyebrow text-black/50">Overall</span>{" "}
                                <span className="whitespace-pre-wrap">{f.body}</span>
                              </>
                            )}
                            {f.kind === "approval" && <span className="font-semibold text-primary">Approved as final</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>

            {r.status !== "approved" && vs.length > 0 && (
              <div className="mt-6 space-y-6">
                <NewVersionForm id={r.id} nextNumber={vs.length + 1} />
                {r.status === "in_production" && <DueDateEditor id={r.id} due={r.next_due_at} turnaround={r.turnaround_days} />}
              </div>
            )}
          </div>

          <div className="space-y-4 text-sm">
            <Field label="Building" value={r.building} />
            <Field label="Feeling" value={r.story} />
            <Field label="Audience" value={r.audience} />
            <Field label="Website" value={r.website} link />
            <Field label="LinkedIn" value={r.linkedin} link />
            <Field label="Other links" value={r.other_links} />
            <Field label="Upload (link works for 24 hours)" value={uploadLinks.get(r.id)} link />
            {r.error && (
              <div className="border border-primary p-3">
                <p className="eyebrow text-primary">What's needed</p>
                <p className="mt-1 leading-relaxed">{r.error}</p>
              </div>
            )}
            {r.research && <Field label="Research" value={r.research.summary} />}
            {r.script && (
              <div>
                <p className="eyebrow text-black/50">Preview script: {r.script.title}</p>
                <ol className="mt-2 list-decimal space-y-2 pl-5">
                  {r.script.scenes.map((s, n) => (
                    <li key={n}>
                      <span className="font-semibold">{s.caption}</span>
                      <span className="block text-black/60">{s.prompt}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {vs.length === 0 && <AdminActions id={r.id} status={r.status} hasScript={Boolean(r.script)} />}
          </div>
        </div>
      </details>
    );
  };

  return (
    <Shell signedIn>
      <p className="eyebrow text-primary">Studio admin</p>
      <h1 className="mt-6 font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl">Projects</h1>
      <p className="mt-6 max-w-xl text-black/60">
        {rows.length} total. Previews {process.env.VIDEO_MODE === "review" ? "wait for your approval before filming" : "film automatically"}.
      </p>

      <section className="mt-12">
        <p className="eyebrow text-primary">Your turn ({yourTurn.length})</p>
        <div className="mt-3 border-t border-black/20">
          {yourTurn.length ? yourTurn.map(renderRow) : <p className="py-6 text-black/60">Nothing waiting on you.</p>}
        </div>
      </section>
      <section className="mt-16">
        <p className="eyebrow text-black/50">Everything else ({rest.length})</p>
        <div className="mt-3 border-t border-black/20">{rest.map(renderRow)}</div>
      </section>
    </Shell>
  );
}

function Field({ label, value, link }: { label: string; value: string | null | undefined; link?: boolean }) {
  if (!value) return null;
  return (
    <div>
      <p className="eyebrow text-black/50">{label}</p>
      {link ? (
        <a href={value} target="_blank" rel="noreferrer" className="break-all underline underline-offset-4">{value}</a>
      ) : (
        <p className="whitespace-pre-wrap leading-relaxed">{value}</p>
      )}
    </div>
  );
}
