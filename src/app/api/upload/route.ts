import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getUser } from "@/lib/supabase/server";

const ALLOWED = ["video/mp4", "video/quicktime", "video/webm", "image/jpeg", "image/png"];

const body = z.object({ filename: z.string().min(1).max(200), contentType: z.string() });

/** Gives a signed-in founder a one-time URL to upload a file straight to storage. */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to upload." }, { status: 401 });
  const parsed = body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success || !ALLOWED.includes(parsed.data.contentType)) {
    return NextResponse.json({ error: "Upload an MP4, MOV, WebM, JPG or PNG file." }, { status: 400 });
  }
  const safe = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const path = `${user.id}/${crypto.randomUUID()}-${safe}`;
  const { data, error } = await createServiceClient().storage.from("uploads").createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: "Couldn't start the upload. Please try again." }, { status: 500 });
  return NextResponse.json({ path: data.path, token: data.token });
}
