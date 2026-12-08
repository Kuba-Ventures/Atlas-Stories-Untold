import { after, NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { dbCreate, runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;

const url = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .pipe(z.union([z.literal(""), z.url()]));

const body = z.object({
  founder_name: z.string().trim().min(1).max(200),
  company_name: z.string().trim().min(1).max(200),
  building: z.string().trim().max(500).default(""),
  story: z.string().trim().max(5000).default(""),
  website: url.default(""),
  linkedin: url.default(""),
  other_links: z.string().trim().max(2000).default(""),
  purpose: z.enum(["fundraising", "pre_launch", "testimonials"]),
  audience: z.string().trim().max(2000).default(""),
  upload_url: z.string().trim().max(1000).default(""),
});

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const parsed = body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Some details look off. Check the links and required fields." }, { status: 400 });
  }
  if (parsed.data.upload_url && !parsed.data.upload_url.startsWith(`uploads/${user.id}/`)) {
    return NextResponse.json({ error: "Upload not recognized." }, { status: 400 });
  }

  const payload = Object.fromEntries(
    Object.entries({ ...parsed.data, email: user.email ?? "" }).map(([k, v]) => [k, v === "" ? null : v]),
  );

  try {
    const created = await dbCreate(user.id, payload);
    after(() => runPipeline(created.id));
    return NextResponse.json({ id: created.id });
  } catch (e) {
    const msg = (e as Error).message;
    if (msg.includes("one_free_video_per_user") || msg.includes("duplicate key")) {
      return NextResponse.json(
        { error: "Your free preview film is already on its way. You'll find it in your account." },
        { status: 409 },
      );
    }
    if (msg.includes("daily_cap_reached")) {
      return NextResponse.json(
        { error: "We've hit today's limit for free preview films. Try again tomorrow, or reply to our email and we'll fit you in." },
        { status: 429 },
      );
    }
    console.error("create request failed", msg);
    return NextResponse.json({ error: "Something went wrong saving your request. Please try again." }, { status: 500 });
  }
}
