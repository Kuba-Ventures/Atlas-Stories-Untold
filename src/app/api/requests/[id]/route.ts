import { NextResponse } from "next/server";
import { getUser, isAdmin } from "@/lib/supabase/server";
import { dbGet, refreshClips } from "@/lib/pipeline";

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
  return NextResponse.json({
    id: r.id,
    status: r.status,
    script: r.script,
    clips: r.clips.filter((c) => c.status === "succeeded").map((c) => ({ scene: c.scene, url: c.url })),
    updated_at: r.updated_at,
  });
}
