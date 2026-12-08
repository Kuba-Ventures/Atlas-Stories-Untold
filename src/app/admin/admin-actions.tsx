"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminActions({ id, status, hasScript }: { id: string; status: string; hasScript: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(action: "film" | "rerun") {
    setBusy(action);
    setMsg(null);
    const res = await fetch(`/api/admin/requests/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    setMsg(res.ok ? "Started. Refresh in a minute." : json.error ?? "Failed");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      {hasScript && status !== "generating" && (
        <button onClick={() => run("film")} disabled={Boolean(busy)}
          className="border-b border-primary pb-1 text-sm font-semibold text-primary disabled:opacity-50">
          {busy === "film" ? "Starting" : status === "ready" ? "Re-film from this script" : "Film this script"}
        </button>
      )}
      <button onClick={() => run("rerun")} disabled={Boolean(busy)}
        className="border-b border-black pb-1 text-sm font-semibold disabled:opacity-50">
        {busy === "rerun" ? "Starting" : "Redo research and script"}
      </button>
      {msg && <span className="text-sm text-black/60">{msg}</span>}
    </div>
  );
}
