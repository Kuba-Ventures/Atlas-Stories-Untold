import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Shell } from "@/components/shell";
import { FilmCard } from "@/components/film-card";
import { createClient, isAdmin } from "@/lib/supabase/server";
import { PURPOSE_LABELS, type Purpose, type VideoRequest } from "@/lib/pipeline";

export const metadata = { title: "Your account | Atlas Studios" };

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) redirect("/login?next=/account");

  const { data } = await supabase
    .from("video_requests")
    .select("id, company_name, purpose, status, script, next_due_at, turnaround_days, created_at")
    .order("created_at", { ascending: false });
  const requests = (data ?? []) as Pick<
    VideoRequest,
    "id" | "company_name" | "purpose" | "status" | "script" | "next_due_at" | "turnaround_days" | "created_at"
  >[];
  const ids = requests.map((r) => r.id);
  const [{ data: versions }, { data: feedback }] = ids.length
    ? await Promise.all([
        supabase.from("video_versions").select("*").in("request_id", ids).order("version_number"),
        supabase.from("version_feedback").select("*").in("request_id", ids).order("created_at"),
      ])
    : [{ data: [] }, { data: [] }];
  const name = (user.user_metadata?.full_name as string | undefined)?.split(" ")[0];
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <Shell signedIn>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-primary">Your account</p>
          <h1 className="mt-6 font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl">
            {name ? `Hello, ${name}.` : "Your films."}
          </h1>
        </div>
        <div className="flex items-center gap-6">
          {isAdmin(user.email) && (
            <Link href="/admin" className="eyebrow text-black/60 hover:text-black">Studio admin</Link>
          )}
          <form action="/auth/signout" method="post">
            <button className="eyebrow text-black/60 hover:text-black">Sign out</button>
          </form>
        </div>
      </div>

      <div className="mt-16">
        {requests.length === 0 ? (
          <div className="border-t border-black/20 py-10">
            <p className="max-w-xl text-lg text-black/70">You haven&apos;t started a film yet.</p>
            <Link href="/start" className="group mt-6 inline-flex items-center gap-3 border-b border-primary pb-2 text-sm font-semibold text-primary">
              Make my free preview film
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
            </Link>
          </div>
        ) : (
          requests.map((r) => (
            <FilmCard
              key={r.id}
              id={r.id}
              company={r.company_name}
              purpose={PURPOSE_LABELS[r.purpose as Purpose]}
              initial={{
                status: r.status,
                script: r.script,
                next_due_at: r.next_due_at,
                turnaround_days: r.turnaround_days,
                versions: (versions ?? []).filter((v) => v.request_id === r.id),
                feedback: (feedback ?? []).filter((f) => f.request_id === r.id),
              }}
            />
          ))
        )}
      </div>

      {requests.length > 0 && (
        <section className="mt-16 grid gap-10 bg-black p-8 text-white md:grid-cols-[1fr_auto] md:items-end md:p-14">
          <div>
            <p className="eyebrow text-primary">The full film</p>
            <h2 className="mt-5 font-display text-5xl leading-[.95] md:text-7xl">
              Ready for the <em className="text-primary">real version?</em>
            </h2>
            <p className="mt-5 max-w-xl text-white/70">
              Your preview is a starting point. Our team directs the full film with you: your voice, your people, your story, at a fraction
              of a production company&apos;s cost.
            </p>
          </div>
          {contact && (
            <a href={`mailto:${contact}?subject=${encodeURIComponent("Full film with Atlas Studios")}`}
              className="group inline-flex items-center gap-3 self-start border-b border-primary pb-2 text-sm font-semibold text-primary">
              Talk to the studio
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
            </a>
          )}
        </section>
      )}
    </Shell>
  );
}
