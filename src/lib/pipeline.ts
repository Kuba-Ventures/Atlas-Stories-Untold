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
  retries?: number;
  startedAt?: string;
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

type RunwayErrorKind = "credits" | "auth" | "rate" | "moderation" | "other";

/** Sorts a Runway error into what we can do about it. */
export function classifyRunwayError(message: string): RunwayErrorKind {
  const m = message.toLowerCase();
  if (m.includes("credit") || m.includes("insufficient") || m.includes("billing")) return "credits";
  if (m.includes("401") || m.includes("403") || m.includes("unauthorized") || m.includes("api key") || m.includes("forbidden")) return "auth";
  if (m.includes("429") || m.includes("rate") || m.includes("too many") || m.includes("concurren") || m.includes("throttl")) return "rate";
  if (m.includes("moderation") || m.includes("safety") || m.includes("content policy") || m.includes("not allowed")) return "moderation";
  return "other";
}

const HOLD_MESSAGES: Record<"credits" | "auth", string> = {
  credits:
    "Filming is on hold: the Runway API account is out of credits. Add API credits at dev.runwayml.com (separate from the Runway subscription), then click Film the preview.",
  auth: "Filming is on hold: Runway rejected the API key. Check RUNWAYML_API_SECRET in Vercel, redeploy, then click Film the preview.",
};

const SAFE_SUFFIX = " Tasteful, cinematic, suitable for all audiences. No text, logos or recognizable real people.";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Starts one Runway task, retrying briefly when busy and once with a gentler prompt if it's flagged. */
async function createSceneTask(client: RunwayML, prompt: string) {
  let text = prompt.slice(0, 1000);
  let softened = false;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const task = await client.textToVideo.create({ model: "gen4.5", promptText: text, ratio: "1280:720", duration: SCENE_SECONDS });
      return { taskId: task.id };
    } catch (e) {
      const message = (e as Error).message;
      const kind = classifyRunwayError(message);
      if (kind === "rate" && attempt < 3) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (kind === "moderation" && !softened) {
        softened = true;
        text = (text.slice(0, 1000 - SAFE_SUFFIX.length) + SAFE_SUFFIX).slice(0, 1000);
        continue;
      }
      return { error: message, kind };
    }
  }
  return { error: "Runway stayed busy; try again shortly.", kind: "rate" as RunwayErrorKind };
}

/** Puts a request on hold for the studio without showing the founder a failure. */
async function hold(id: string, error: string, patch: Partial<Pick<VideoRequest, "clips">> = {}) {
  console.warn(`Request ${id} on hold: ${error}`);
  await dbUpdate(id, { ...patch, status: "awaiting_review", error });
}

export async function startClips(id: string) {
  const r = await dbGet(id);
  if (!r?.script) {
    await hold(id, "There's no script to film yet. Click Redo research and script.");
    return;
  }
  const client = runway();
  if (!client) {
    await hold(id, "Video generation isn't connected yet (missing Runway API key).");
    return;
  }
  const clips: Clip[] = [];
  for (const [i, scene] of r.script.scenes.entries()) {
    const res = await createSceneTask(client, scene.prompt);
    if ("taskId" in res && res.taskId) {
      clips.push({ scene: i, taskId: res.taskId, status: "running", retries: 0, startedAt: new Date().toISOString() });
      continue;
    }
    const kind = res.kind ?? "other";
    if (kind === "credits" || kind === "auth") {
      // No point trying the other scenes; hold the whole request until the account is fixed.
      await hold(id, HOLD_MESSAGES[kind], { clips: [] });
      return;
    }
    clips.push({ scene: i, status: "failed", error: res.error });
  }
  if (clips.every((c) => c.status === "failed")) {
    await hold(id, `Every scene failed to start in Runway: ${clips[0]?.error ?? "unknown error"}`, { clips });
    return;
  }
  await dbUpdate(id, { status: "generating", clips, error: null });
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
        const reason = "failure" in task ? String(task.failure) : "Generation failed";
        const prompt = r.script?.scenes[c.scene]?.prompt;
        if ((c.retries ?? 0) < 1 && prompt && classifyRunwayError(reason) !== "credits") {
          const retry = await createSceneTask(client, classifyRunwayError(reason) === "moderation" ? prompt + SAFE_SUFFIX : prompt);
          if ("taskId" in retry && retry.taskId) {
            clips.push({ ...c, taskId: retry.taskId, retries: (c.retries ?? 0) + 1, startedAt: new Date().toISOString(), error: reason });
            changed = true;
            continue;
          }
        }
        clips.push({ ...c, status: "failed", error: reason });
        changed = true;
      } else if (c.startedAt && Date.now() - new Date(c.startedAt).getTime() > 45 * 60 * 1000) {
        clips.push({ ...c, status: "failed", error: "Runway took longer than 45 minutes" });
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
  if (done && !anyOk) {
    await hold(r.id, `Every scene failed in Runway: ${clips[0]?.error ?? "unknown error"}`, { clips });
    return (await dbGet(r.id)) ?? r;
  }
  const status = done ? "ready" : "generating";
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
  return dbUpdate(r.id, { clips, status, error: null });
}

// ---------- orchestration ----------

/** Runs research and scripting, then starts filming unless review mode is on. Safe to run in the background. */
export async function runPipeline(id: string, opts: { skipReview?: boolean } = {}) {
  try {
    let r = await dbGet(id);
    if (!r) return;
    await dbUpdate(id, { status: "researching", error: null });

    let brief: { summary: string; sources?: string[] };
    try {
      brief = await research(r);
      if (!brief.summary?.trim()) throw new Error("Empty research result");
    } catch (e) {
      // Research is helpful, not essential: carry on with what the founder told us.
      console.warn(`Research failed for ${id}:`, (e as Error).message);
      brief = {
        summary: `Web research wasn't available. Work only from the founder's own description: ${r.company_name}. ${r.building ?? ""} ${r.story ?? ""}`.trim(),
        sources: [],
      };
    }
    r = await dbUpdate(id, { research: brief, status: "scripting" });

    let script: Script;
    try {
      script = await writeScript(r, brief.summary);
      if (!script?.scenes?.length) throw new Error("The script came back without scenes");
    } catch (e) {
      await hold(id, `Script writing failed: ${(e as Error).message}. Click Redo research and script to try again.`);
      return;
    }
    await dbUpdate(id, { script });

    if (process.env.VIDEO_MODE === "review" && !opts.skipReview) {
      await dbUpdate(id, { status: "awaiting_review", error: null });
      return;
    }
    await startClips(id);
  } catch (e) {
    await hold(id, `Something unexpected went wrong: ${(e as Error).message}`).catch(() => {});
  }
}

/** True when a request has sat in an early step long enough that its background job must have died. */
export function isStuck(r: Pick<VideoRequest, "status" | "updated_at">) {
  return ["queued", "researching", "scripting"].includes(r.status) && Date.now() - new Date(r.updated_at).getTime() > 10 * 60 * 1000;
}
