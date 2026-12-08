"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowUpRight, Upload } from "lucide-react";

const inputCls = "field-input text-black placeholder:text-black/40";

const purposes = [
  { value: "fundraising", label: "Fundraising", hint: "A film for investors: the problem, the future, why now." },
  { value: "pre_launch", label: "Before it's built", hint: "Show the business thriving before it's done." },
  { value: "testimonials", label: "Testimonials", hint: "The people you serve and what changes for them." },
] as const;

type Defaults = { founder_name: string; building: string; story: string };

export function IntakeForm({ defaults }: { defaults: Defaults }) {
  const router = useRouter();
  const [form, setForm] = useState({
    founder_name: defaults.founder_name,
    company_name: "",
    building: defaults.building,
    story: defaults.story,
    website: "",
    linkedin: "",
    other_links: "",
    purpose: "" as "" | (typeof purposes)[number]["value"],
    audience: "",
    upload_url: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.purpose) {
      setError("Choose what the film is for.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let upload_url = form.upload_url;
      if (file) {
        if (file.size > 200 * 1024 * 1024) throw new Error("That file is over 200 MB. Share a link to it instead.");
        setUploading(true);
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, contentType: file.type }),
        });
        const ticket = await res.json();
        if (!res.ok) throw new Error(ticket.error ?? "Upload failed.");
        const { error: upErr } = await createClient().storage.from("uploads").uploadToSignedUrl(ticket.path, ticket.token, file, {
          contentType: file.type,
        });
        setUploading(false);
        if (upErr) throw new Error("Upload failed. Try a smaller file or share a link instead.");
        upload_url = `uploads/${ticket.path}`;
      }
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, upload_url }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      router.push(`/account?new=${json.id}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      setUploading(false);
    }
  }

  return (
    <form onSubmit={submit} className="border-t border-black/20" aria-busy={busy}>
      <fieldset className="min-w-0">
        <legend className="eyebrow pt-6 text-black/50">01 / The basics</legend>
        <div className="grid gap-x-10 md:grid-cols-2">
          <label className="block border-b border-black/20 py-5">
            <span className="eyebrow block text-black/60">Your name</span>
            <input required maxLength={200} autoComplete="name" value={form.founder_name} onChange={set("founder_name")} className={inputCls} />
          </label>
          <label className="block border-b border-black/20 py-5">
            <span className="eyebrow block text-black/60">Company name</span>
            <input required maxLength={200} autoComplete="organization" value={form.company_name} onChange={set("company_name")} className={inputCls} />
          </label>
        </div>
        <label className="block border-b border-black/20 py-5">
          <span className="eyebrow block text-black/60">What are you building?</span>
          <input maxLength={500} value={form.building} onChange={set("building")} placeholder="A sentence is enough" className={inputCls} />
        </label>
        <label className="block border-b border-black/20 py-5">
          <span className="eyebrow block text-black/60">The thought you want people to feel</span>
          <textarea maxLength={5000} rows={3} value={form.story} onChange={set("story")} placeholder="The why beneath the what"
            className={`${inputCls} resize-none`} />
        </label>
      </fieldset>

      <fieldset className="mt-10 min-w-0">
        <legend className="eyebrow text-black/50">02 / What the film is for</legend>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {purposes.map((p) => (
            <label key={p.value}
              className={`cursor-pointer border p-5 transition-colors ${form.purpose === p.value ? "border-primary bg-primary/5" : "border-black/20 hover:border-black/50"}`}>
              <input type="radio" name="purpose" value={p.value} checked={form.purpose === p.value}
                onChange={() => setForm({ ...form, purpose: p.value })} className="sr-only" />
              <span className="font-display text-3xl">{p.label}</span>
              <span className="mt-2 block text-sm leading-relaxed text-black/60">{p.hint}</span>
            </label>
          ))}
        </div>
        <label className="mt-2 block border-b border-black/20 py-5">
          <span className="eyebrow block text-black/60">Who should see it? (optional)</span>
          <input maxLength={2000} value={form.audience} onChange={set("audience")}
            placeholder="Seed investors, early customers, our first 100 members…" className={inputCls} />
        </label>
      </fieldset>

      <fieldset className="mt-10 min-w-0">
        <legend className="eyebrow text-black/50">03 / Where we can learn about you</legend>
        <div className="grid gap-x-10 md:grid-cols-2">
          <label className="block border-b border-black/20 py-5">
            <span className="eyebrow block text-black/60">Website</span>
            <input inputMode="url" maxLength={500} value={form.website} onChange={set("website")} placeholder="yourcompany.com" className={inputCls} />
          </label>
          <label className="block border-b border-black/20 py-5">
            <span className="eyebrow block text-black/60">Your LinkedIn</span>
            <input inputMode="url" maxLength={500} value={form.linkedin} onChange={set("linkedin")} placeholder="linkedin.com/in/…" className={inputCls} />
          </label>
        </div>
        <label className="block border-b border-black/20 py-5">
          <span className="eyebrow block text-black/60">Other links (optional)</span>
          <textarea maxLength={2000} rows={2} value={form.other_links} onChange={set("other_links")}
            placeholder="Press, a pitch deck link, an existing video, social profiles" className={`${inputCls} resize-none`} />
        </label>
        <div className="border-b border-black/20 py-5">
          <span className="eyebrow block text-black/60">Upload a video or image (optional)</span>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-3 border border-black/30 px-4 py-3 text-sm hover:border-black">
            <Upload size={16} strokeWidth={1.5} aria-hidden />
            {file ? file.name : "Choose a file, up to 200 MB"}
            <input type="file" accept="video/*,image/jpeg,image/png" className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          {uploading && <p className="mt-3 text-sm text-black/60">Uploading your file…</p>}
        </div>
      </fieldset>

      {error && <p role="alert" className="mt-6 text-sm text-primary">{error}</p>}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
        <p className="max-w-sm text-sm text-black/60">
          By continuing you agree that we can look up public information about you and your company to make your film.
        </p>
        <button type="submit" disabled={busy}
          className="group inline-flex items-center gap-3 border-b border-primary pb-2 text-sm font-semibold text-primary disabled:cursor-wait disabled:opacity-50">
          {busy ? "Starting your film" : "Make my preview film"}
          <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
        </button>
      </div>
    </form>
  );
}
