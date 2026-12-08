"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

async function post(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/admin/requests/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Failed");
  return json;
}

export function AdminActions({ id, status, hasScript }: { id: string; status: string; hasScript: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(action: "film" | "rerun") {
    setBusy(action);
    setMsg(null);
    try {
      await post(id, { action });
      setMsg("Started. Refresh in a minute.");
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      {hasScript && status !== "generating" && (
        <button onClick={() => run("film")} disabled={Boolean(busy)} className="border-b border-primary pb-1 text-sm font-semibold text-primary disabled:opacity-50">
          {busy === "film" ? "Starting" : "Film the preview"}
        </button>
      )}
      <button onClick={() => run("rerun")} disabled={Boolean(busy)} className="border-b border-black pb-1 text-sm font-semibold disabled:opacity-50">
        {busy === "rerun" ? "Starting" : "Redo research and script"}
      </button>
      {msg && <span className="text-sm text-black/60">{msg}</span>}
    </div>
  );
}

export function NewVersionForm({ id, nextNumber }: { id: string; nextNumber: number }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setMsg("Choose the video file first.");
      return;
    }
    setBusy(true);
    setMsg("Uploading…");
    try {
      const ticket = await post(id, { action: "upload_ticket", filename: file.name });
      const { error } = await createClient().storage.from("films").uploadToSignedUrl(ticket.path, ticket.token, file, {
        contentType: file.type || "video/mp4",
      });
      if (error) throw new Error(`Upload failed: ${error.message}`);
      await post(id, { action: "add_version", path: ticket.path, note });
      setMsg(`Version ${nextNumber} is live in their portal.`);
      setFile(null);
      setNote("");
      router.refresh();
    } catch (err) {
      setMsg((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={publish} className="border border-black p-4">
      <p className="font-semibold">Publish version {nextNumber}</p>
      <input type="file" accept="video/mp4,video/quicktime" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-3 block text-sm" />
      <label className="mt-3 block">
        <span className="eyebrow text-black/50">Note to the founder (optional)</span>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What changed in this version and what you'd like them to look at"
          className="field-input resize-none border-b border-black/20 text-base text-black placeholder:text-black/40"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button disabled={busy} className="border-b border-primary pb-1 text-sm font-semibold text-primary disabled:opacity-50">
          {busy ? "Publishing" : `Publish to their portal`}
        </button>
        {msg && <span className="text-sm text-black/60">{msg}</span>}
      </div>
    </form>
  );
}

export function DueDateEditor({ id, due, turnaround }: { id: string; due: string | null; turnaround: number }) {
  const router = useRouter();
  const toLocal = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }) : "");
  const [date, setDate] = useState(toLocal(due));
  const [days, setDays] = useState(String(turnaround));
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      if (date) await post(id, { action: "set_due", date: `${date}T17:00:00-08:00` });
      if (Number(days) !== turnaround) await post(id, { action: "set_turnaround", days: Number(days) });
      setMsg("Saved. The founder sees the new date.");
      router.refresh();
    } catch (err) {
      setMsg((err as Error).message);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-wrap items-end gap-6 text-sm">
      <label>
        <span className="eyebrow block text-black/50">Next version due</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-2 border border-black/30 px-2 py-1" />
      </label>
      <label>
        <span className="eyebrow block text-black/50">Turnaround after feedback</span>
        <span className="mt-2 flex items-center gap-2">
          <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} className="w-16 border border-black/30 px-2 py-1" />
          business days
        </span>
      </label>
      <button className="border-b border-black pb-1 font-semibold">Save</button>
      {msg && <span className="text-black/60">{msg}</span>}
    </form>
  );
}
