import { after, NextResponse } from "next/server";
import { getUser, isAdmin } from "@/lib/supabase/server";
import { dbGet, dbUpdate, runPipeline, startClips } from "@/lib/pipeline";

export const maxDuration = 300;

/** Admin actions: "film" starts video generation for a reviewed script; "rerun" redoes research, script and film. */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/requests/[id]">) {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { id } = await ctx.params;
  const { action } = (await req.json().catch(() => ({}))) as { action?: string };
  const r = await dbGet(id);
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "film") {
    if (!r.script) return NextResponse.json({ error: "No script yet" }, { status: 400 });
    await dbUpdate(id, { status: "generating", clips: [], error: null });
    after(() => startClips(id));
  } else if (action === "rerun") {
    await dbUpdate(id, { status: "queued", clips: [], error: null });
    after(() => runPipeline(id, { skipReview: true }));
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
