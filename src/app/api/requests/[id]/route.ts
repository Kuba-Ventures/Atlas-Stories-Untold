import { NextResponse } from "next/server";
import { getUser, isAdmin } from "@/lib/supabase/server";
import { dbFeedback, dbGet, dbVersions, refreshClips } from "@/lib/pipeline";

export const maxDuration = 120;

export async function GET(_req: Request, ctx: RouteContext<"/api/requests/[id]">) {
  const { id } = await ctx.params;
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  let r = await dbGet(id);
  if (!r || (r.user_id !== user.id && !isAdmin(user.email))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  r = await refreshClips(r);
  const [versions, feedback] = await Promise.all([dbVersions([id]), dbFeedback([id])]);
  return NextResponse.json({
    status: r.status,
    script: r.script,
    next_due_at: r.next_due_at,
    turnaround_days: r.turnaround_days,
    versions,
    feedback: feedback.filter((f) => f.user_id === r.user_id),
  });
}
