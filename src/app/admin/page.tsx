import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { createServiceClient, getUser, isAdmin } from "@/lib/supabase/server";
import { dbList, PURPOSE_LABELS } from "@/lib/pipeline";
import { AdminActions } from "./admin-actions";

export const metadata = { title: "Studio admin | Atlas Studios" };

const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

export default async function AdminPage() {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) notFound();
  const rows = await dbList();
  const uploads = createServiceClient().storage.from("uploads");
  const uploadLinks = new Map<string, string>();
  for (const r of rows) {
    if (r.upload_url?.startsWith("uploads/")) {
      const { data } = await uploads.createSignedUrl(r.upload_url.slice("uploads/".length), 60 * 60 * 24);
      if (data) uploadLinks.set(r.id, data.signedUrl);
    }
  }

  return (
    <Shell signedIn>
      <p className="eyebrow text-primary">Studio admin</p>
      <h1 className="mt-6 font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl">Requests</h1>
      <p className="mt-6 max-w-xl text-black/60">
        {rows.length} total. Mode: {process.env.VIDEO_MODE === "review" ? "you approve each script before filming" : "films start automatically"}.
      </p>

      <div className="mt-12 border-t border-black/20">
        {rows.map((r) => (
          <details key={r.id} className="group border-b border-black/20 py-6">
            <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-4">
              <span>
                <span className="font-display text-3xl">{r.company_name}</span>
                <span className="ml-3 text-black/60">{r.founder_name}{r.email ? ` · ${r.email}` : ""}</span>
              </span>
              <span className="flex items-center gap-4">
                <span className="eyebrow text-black/50">{PURPOSE_LABELS[r.purpose]}</span>
                <span className={`eyebrow ${r.status === "failed" ? "text-primary" : r.status === "ready" ? "text-black" : "text-black/60"}`}>
                  {r.status.replace("_", " ")}
                </span>
                <span className="eyebrow text-black/40">{fmt.format(new Date(r.created_at))}</span>
              </span>
            </summary>
            <div className="mt-6 grid gap-8 md:grid-cols-2">
              <div className="space-y-4 text-sm">
                <Field label="Building" value={r.building} />
                <Field label="Feeling" value={r.story} />
                <Field label="Audience" value={r.audience} />
                <Field label="Website" value={r.website} link />
                <Field label="LinkedIn" value={r.linkedin} link />
                <Field label="Other links" value={r.other_links} />
                <Field label="Upload (link works for 24 hours)" value={uploadLinks.get(r.id)} link />
                {r.error && <Field label="Error" value={r.error} />}
                <AdminActions id={r.id} status={r.status} hasScript={Boolean(r.script)} />
              </div>
              <div className="space-y-4 text-sm">
                {r.research && <Field label="Research" value={r.research.summary} />}
                {r.script && (
                  <div>
                    <p className="eyebrow text-black/50">Script: {r.script.title}</p>
                    <ol className="mt-2 list-decimal space-y-2 pl-5">
                      {r.script.scenes.map((s, n) => (
                        <li key={n}>
                          <span className="font-semibold">{s.caption}</span>
                          <span className="block text-black/60">{s.prompt}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-2">Closing: {r.script.closingLine}</p>
                  </div>
                )}
                {r.clips.some((c) => c.url) && (
                  <div className="flex flex-wrap gap-3">
                    {r.clips.filter((c) => c.url).map((c) => (
                      <a key={c.scene} href={c.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                        Scene {c.scene + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </details>
        ))}
      </div>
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
