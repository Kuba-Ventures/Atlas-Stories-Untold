import { after, NextResponse } from "next/server";
import { createServiceClient, getUser, isAdmin } from "@/lib/supabase/server";
import { dbAddVersion, dbGet, dbUpdate, dbVersions, runPipeline, startClips } from "@/lib/pipeline";

export const maxDuration = 300;

type Body = {
  action?: string;
  date?: string;
  days?: number;
  filename?: string;
  path?: string;
  note?: string;
};

/**
 * Studio actions on a request:
 * film / rerun: AI preview controls.
 * set_due: change the date the next version is promised by.
 * set_turnaround: business days added after each round of feedback.
 * upload_ticket + add_version: upload a new cut and publish it as the next version.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/requests/[id]">) {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as Body;
  const r = await dbGet(id);
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });

  switch (b.action) {
    case "film": {
      if (!r.script) return NextResponse.json({ error: "No script yet" }, { status: 400 });
      await dbUpdate(id, { status: "generating", clips: [], error: null });
      after(() => startClips(id));
      return NextResponse.json({ ok: true });
    }
    case "rerun": {
      await dbUpdate(id, { status: "queued", clips: [], error: null });
      after(() => runPipeline(id, { skipReview: true }));
      return NextResponse.json({ ok: true });
    }
    case "set_due": {
      const d = b.date ? new Date(b.date) : null;
      if (b.date && (!d || Number.isNaN(d.getTime()))) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
      await dbUpdate(id, { next_due_at: d ? d.toISOString() : null });
      return NextResponse.json({ ok: true });
    }
    case "set_turnaround": {
      const days = Math.round(Number(b.days));
      if (!Number.isFinite(days) || days < 1 || days > 30) return NextResponse.json({ error: "Use 1 to 30 days" }, { status: 400 });
      await dbUpdate(id, { turnaround_days: days });
      return NextResponse.json({ ok: true });
    }
    case "upload_ticket": {
      const safe = (b.filename ?? "cut.mp4").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
      const path = `${id}/studio-${crypto.randomUUID().slice(0, 8)}-${safe}`;
      const { data, error } = await createServiceClient().storage.from("films").createSignedUploadUrl(path);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ path: data.path, token: data.token });
    }
    case "add_version": {
      if (!b.path || !b.path.startsWith(`${id}/`)) return NextResponse.json({ error: "Upload the video first" }, { status: 400 });
      const url = createServiceClient().storage.from("films").getPublicUrl(b.path).data.publicUrl;
      const v = await dbAddVersion({
        request_id: id,
        source: "studio",
        clips: [],
        video_url: url,
        studio_note: b.note?.trim() || null,
      });
      await dbUpdate(id, { status: "ready", next_due_at: null, error: null });
      return NextResponse.json({ ok: true, version: v.version_number });
    }
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/requests/[id]">) {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { id } = await ctx.params;
  return NextResponse.json({ versions: await dbVersions([id]) });
}
