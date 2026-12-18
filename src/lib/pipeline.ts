import "server-only";
import { generateText, Output, type LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import RunwayML from "@runwayml/sdk";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";

export type Purpose = "fundraising" | "pre_launch" | "testimonials";

export type Clip = {
  scene: number;
  taskId?: string;
  status: "pending" | "running" | "succeeded" | "failed";
  url?: string;
  error?: string;
};

export type Scene = { prompt: string; caption: string };
export type Script = { title: string; logline: string; scenes: Scene[]; closingLine: string };

export type VideoRequest = {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  founder_name: string;
  email: string | null;
  company_name: string;
  building: string | null;
  story: string | null;
  website: string | null;
  linkedin: string | null;
  other_links: string | null;
  purpose: Purpose;
  audience: string | null;
  upload_url: string | null;
  is_free: boolean;
  status: RequestStatus;
  research: { summary: string; sources?: string[] } | null;
  script: Script | null;
  clips: Clip[];
  error: string | null;
  next_due_at: string | null;
  turnaround_days: number;
};

export type RequestStatus =
  | "queued"
  | "researching"
  | "scripting"
  | "awaiting_review"
  | "generating"
  | "ready"
  | "in_production"
  | "approved"
  | "failed";

export type Version = {
  id: string;
  request_id: string;
  version_number: number;
  source: "ai" | "studio";
  clips: { scene: number; url?: string }[];
  video_url: string | null;
  studio_note: string | null;
  created_at: string;
};

export type Feedback = {
  id: string;
  version_id: string;
  request_id: string;
  user_id: string;
  kind: "note" | "comment" | "approval";
  at_seconds: number | null;
  body: string | null;
  created_at: string;
};

export const PURPOSE_LABELS: Record<Purpose, string> = {
  fundraising: "Fundraising",
  pre_launch: "Show what you're building before it's done",
  testimonials: "Testimonials",
};

const RESEARCH_MODEL = process.env.RESEARCH_MODEL ?? "perplexity/sonar";
const SCRIPT_MODEL = process.env.SCRIPT_MODEL ?? "anthropic/claude-opus-4.6";
const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
const FALLBACK_SCRIPT_MODEL = process.env.FALLBACK_SCRIPT_MODEL ?? "perplexity/sonar";
const SCENE_SECONDS = 8;
const SCENE_COUNT = 3;

// ---------- database (server-only, uses the Supabase secret key) ----------

export async function dbCreate(userId: string, payload: Record<string, string | null>) {
  const { data, error } = await createServiceClient().rpc("pl_create_request", { p_user_id: userId, p: payload });
  if (error) throw new Error(error.message);
  return data as VideoRequest;
}

export async function dbUpdate(
  id: string,
  patch: Partial<Pick<VideoRequest, "status" | "research" | "script" | "clips" | "error" | "next_due_at" | "turnaround_days">>,
) {
  const { data, error } = await createServiceClient()
    .from("video_requests")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as VideoRequest;
}

export async function dbGet(id: string) {
  const { data, error } = await createServiceClient().from("video_requests").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as VideoRequest | null;
}

export async function dbList() {
  const { data, error } = await createServiceClient()
    .from("video_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as VideoRequest[];
}

export async function dbVersions(requestIds: string[]) {
  if (requestIds.length === 0) return [] as Version[];
  const { data, error } = await createServiceClient()
    .from("video_versions")
    .select("*")
    .in("request_id", requestIds)
    .order("version_number", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Version[];
}

export async function dbFeedback(requestIds: string[]) {
  if (requestIds.length === 0) return [] as Feedback[];
  const { data, error } = await createServiceClient()
    .from("version_feedback")
    .select("*")
    .in("request_id", requestIds)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Feedback[];
}

export async function dbAddVersion(v: Pick<Version, "request_id" | "source" | "clips" | "video_url" | "studio_note">) {
  const db = createServiceClient();
  const { data: last } = await db
    .from("video_versions")
    .select("version_number")
    .eq("request_id", v.request_id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await db
    .from("video_versions")
    .insert({ ...v, version_number: (last?.version_number ?? 0) + 1 })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Version;
}

/** Adds business days (Mon to Fri) to a date, landing at 5pm Pacific. */
export function addBusinessDays(from: Date, days: number) {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) added++;
  }
  d.setUTCHours(1, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

// ---------- step 1: research ----------

async function research(r: VideoRequest) {
  const { text, sources } = await generateText({
    model: RESEARCH_MODEL,
    prompt: `Research this founder and company for a short promotional film. Use public web sources only.

Founder: ${r.founder_name}
Company: ${r.company_name}
What they're building (their words): ${r.building ?? "not given"}
Website: ${r.website ?? "not given"}
LinkedIn: ${r.linkedin ?? "not given"}
Other links: ${r.other_links ?? "none"}

Write a factual brief under 250 words: what the company does, who it serves, stage and traction if public, notable facts, the
founder's background, and the setting or visual world the business lives in (places, people, products). If you can't find something,
say so plainly. Don't guess.`,
  });
  const urls = (sources ?? [])
    .map((s) => ("url" in s ? (s.url as string) : null))
    .filter((u): u is string => Boolean(u))
    .slice(0, 8);
  return { summary: text, sources: urls };
}

// ---------- step 2: script ----------

const scriptSchema = z.object({
  title: z.string().describe("Short film title, 2 to 6 words"),
  logline: z.string().describe("One sentence describing the film"),
  scenes: z
    .array(
      z.object({
        prompt: z
          .string()
          .max(950)
          .describe(
            "Detailed text-to-video prompt for one 8-second cinematic shot: subject, setting, action, camera movement, lighting, mood. No on-screen text, no logos, no real people's likenesses or names.",
          ),
        caption: z.string().max(90).describe("Short on-screen line shown over this shot, in the founder's voice"),
      }),
    )
    .length(SCENE_COUNT),
  closingLine: z.string().max(80).describe("Final line shown at the end, can include the company name"),
});

async function writeScript(r: VideoRequest, brief: string): Promise<Script> {
  const purposeGuide: Record<Purpose, string> = {
    fundraising: "Investors are the audience. Show the problem, the future the company creates, and why now. Confident and ambitious.",
    pre_launch:
      "Show the business as if it already exists and is thriving: the finished product, the full room, the community. Build excitement before launch.",
    testimonials:
      "Show the people the company serves and how their lives change. Warm and human. Captions read like short customer reflections, without naming real people.",
  };
  const prompt = `You are the creative director at Atlas Studios, a studio that makes short films for founders. Write a ${SCENE_COUNT * SCENE_SECONDS}-second
preview film made of ${SCENE_COUNT} AI-generated shots of ${SCENE_SECONDS} seconds each.

Purpose: ${PURPOSE_LABELS[r.purpose]}. ${purposeGuide[r.purpose]}
Audience notes from the founder: ${r.audience ?? "none"}
What they're building (their words): ${r.building ?? "not given"}
The feeling they want people to have (their words): ${r.story ?? "not given"}

Research brief:
${brief}

Rules: keep visuals consistent across shots (same world, palette, time of day). Cinematic, grounded, believable. Never depict real
named people or copy brands or logos. Captions are short, plain, and specific to this company.`;
  // Order: Claude on the Lawrence Labs API key, Claude through Vercel AI Gateway, then the research model.
  const models: { name: string; model: LanguageModel }[] = [];
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    const anthropic = createAnthropic({ apiKey });
    models.push({ name: `anthropic:${CLAUDE_MODEL}`, model: anthropic(CLAUDE_MODEL) });
  }
  models.push({ name: SCRIPT_MODEL, model: SCRIPT_MODEL }, { name: FALLBACK_SCRIPT_MODEL, model: FALLBACK_SCRIPT_MODEL });
  let lastError: unknown;
  for (const m of models) {
    try {
      const { output } = await generateText({ model: m.model, output: Output.object({ schema: scriptSchema }), prompt });
      return output as Script;
    } catch (e) {
      lastError = e;
      console.warn(`Script model ${m.name} failed, trying the next one:`, (e as Error).message);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("No script model available");
}

// ---------- step 3: video ----------

function runway() {
  const key = process.env.RUNWAYML_API_SECRET ?? process.env.runwayml_api_secret;
  return key ? new RunwayML({ apiKey: key }) : null;
}

export async function startClips(id: string) {
  const r = await dbGet(id);
  if (!r?.script) throw new Error("No script to film");
  const client = runway();
  if (!client) {
    await dbUpdate(id, { status: "awaiting_review", error: "Video generation isn't connected yet (missing Runway API key)." });
    return;
  }
  const clips: Clip[] = [];
  for (const [i, scene] of r.script.scenes.entries()) {
    try {
      const task = await client.textToVideo.create({
        model: "gen4.5",
        promptText: scene.prompt.slice(0, 1000),
        ratio: "1280:720",
        duration: SCENE_SECONDS,
      });
      clips.push({ scene: i, taskId: task.id, status: "running" });
    } catch (e) {
      clips.push({ scene: i, status: "failed", error: (e as Error).message });
    }
  }
  const allFailed = clips.every((c) => c.status === "failed");
  await dbUpdate(id, {
    status: allFailed ? "failed" : "generating",
    clips,
    error: allFailed ? clips[0]?.error ?? "Video generation failed" : null,
  });
}

/** Checks Runway for finished clips, copies them to permanent storage and marks the film ready. */
export async function refreshClips(r: VideoRequest): Promise<VideoRequest> {
  if (r.status !== "generating") return r;
  const client = runway();
  if (!client) return r;
  let changed = false;
  const clips: Clip[] = [];
  for (const c of r.clips) {
    if (c.status !== "running" || !c.taskId) {
      clips.push(c);
      continue;
    }
    try {
      const task = await client.tasks.retrieve(c.taskId);
      if (task.status === "SUCCEEDED") {
        const res = await fetch(task.output[0]);
        if (!res.ok) throw new Error(`Download failed: ${res.status}`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        const path = `${r.id}/scene-${c.scene + 1}-${crypto.randomUUID().slice(0, 8)}.mp4`;
        const storage = createServiceClient().storage.from("films");
        const { error } = await storage.upload(path, bytes, { contentType: "video/mp4", upsert: true });
        if (error) throw new Error(error.message);
        clips.push({ ...c, status: "succeeded", url: storage.getPublicUrl(path).data.publicUrl });
        changed = true;
      } else if (task.status === "FAILED" || task.status === "CANCELLED") {
        clips.push({ ...c, status: "failed", error: "failure" in task ? String(task.failure) : "Generation failed" });
        changed = true;
      } else {
        clips.push(c);
      }
    } catch {
      clips.push(c);
    }
  }
  if (!changed) return r;
  const done = clips.every((c) => c.status !== "running" && c.status !== "pending");
  const anyOk = clips.some((c) => c.status === "succeeded");
  const status = done ? (anyOk ? "ready" : "failed") : "generating";
  if (done && anyOk) {
    const existing = await dbVersions([r.id]);
    if (!existing.some((v) => v.source === "ai")) {
      await dbAddVersion({
        request_id: r.id,
        source: "ai",
        clips: clips.filter((c) => c.status === "succeeded").map((c) => ({ scene: c.scene, url: c.url })),
        video_url: null,
        studio_note: null,
      }).catch(() => {});
    }
  }
  return dbUpdate(r.id, { clips, status, error: done && !anyOk ? "Every scene failed to generate" : null });
}

// ---------- orchestration ----------

/** Runs research and scripting, then starts filming unless review mode is on. Safe to run in the background. */
export async function runPipeline(id: string, opts: { skipReview?: boolean } = {}) {
  try {
    let r = await dbGet(id);
    if (!r) return;
    await dbUpdate(id, { status: "researching", error: null });
    const brief = await research(r);
    r = await dbUpdate(id, { research: brief, status: "scripting" });
    const script = await writeScript(r, brief.summary);
    await dbUpdate(id, { script });
    if (process.env.VIDEO_MODE === "review" && !opts.skipReview) {
      await dbUpdate(id, { status: "awaiting_review" });
      return;
    }
    await startClips(id);
  } catch (e) {
    await dbUpdate(id, { status: "failed", error: (e as Error).message }).catch(() => {});
  }
}
