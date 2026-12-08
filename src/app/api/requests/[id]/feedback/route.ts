import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getUser } from "@/lib/supabase/server";
import { addBusinessDays, dbGet, dbUpdate, dbVersions } from "@/lib/pipeline";

const body = z.object({
  versionId: z.uuid(),
  notes: z.array(z.object({ at: z.number().min(0).max(3600), body: z.string().trim().min(1).max(2000) })).max(50).default([]),
  comment: z.string().trim().max(5000).default(""),
  approve: z.boolean().default(false),
});

/** A founder sends notes on the latest version, or approves it as final. */
export async function POST(req: Request, ctx: RouteContext<"/api/requests/[id]/feedback">) {
  const { id } = await ctx.params;
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Something in your feedback looks off." }, { status: 400 });
  const { versionId, notes, comment, approve } = parsed.data;

  const r = await dbGet(id);
  if (!r || r.user_id !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (r.status !== "ready") {
    return NextResponse.json({ error: "This version isn't open for feedback right now." }, { status: 409 });
  }
  const versions = await dbVersions([id]);
  const latest = versions.at(-1);
  if (!latest || latest.id !== versionId) {
    return NextResponse.json({ error: "There's a newer version. Refresh the page to see it." }, { status: 409 });
  }
  if (!approve && notes.length === 0 && !comment) {
    return NextResponse.json({ error: "Add a note or a comment, or approve this version." }, { status: 400 });
  }

  const rows = [
    ...notes.map((n) => ({ kind: "note", at_seconds: Math.round(n.at * 10) / 10, body: n.body })),
    ...(comment ? [{ kind: "comment", at_seconds: null, body: comment }] : []),
    ...(approve ? [{ kind: "approval", at_seconds: null, body: null }] : []),
  ].map((f) => ({ ...f, version_id: versionId, request_id: id, user_id: user.id }));

  const { error } = await createServiceClient().from("version_feedback").insert(rows);
  if (error) return NextResponse.json({ error: "Couldn't save your feedback. Please try again." }, { status: 500 });

  if (approve) {
    await dbUpdate(id, { status: "approved", next_due_at: null });
  } else {
    const due = addBusinessDays(new Date(), r.turnaround_days || 3);
    await dbUpdate(id, { status: "in_production", next_due_at: due.toISOString() });
  }
  return NextResponse.json({ ok: true });
}
