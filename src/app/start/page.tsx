import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { createClient } from "@/lib/supabase/server";
import { IntakeForm } from "./intake-form";

export const metadata = { title: "Start your film | Atlas Studios" };

export default async function StartPage({ searchParams }: PageProps<"/start">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/login?next=/start");

  const { count } = await supabase.from("video_requests").select("id", { count: "exact", head: true }).eq("is_free", true);
  if ((count ?? 0) > 0) redirect("/account");

  const sp = await searchParams;
  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  return (
    <Shell signedIn>
      <div className="grid gap-14 md:grid-cols-[.8fr_1.2fr] md:gap-24">
        <div>
          <p className="eyebrow text-primary">Your preview film</p>
          <h1 className="mt-6 font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl">
            Tell us where <em className="text-primary">to look.</em>
          </h1>
          <p className="mt-7 max-w-sm text-base leading-relaxed text-black/70">
            We&apos;ll research your company from the links you share, write a short script around your purpose, and make a preview film of
            about 25 seconds. It lands in your account, usually within the hour.
          </p>
        </div>
        <IntakeForm
          defaults={{
            founder_name: pick("name") ?? meta.full_name ?? "",
            building: pick("building") ?? meta.building ?? "",
            story: pick("story") ?? meta.story ?? "",
          }}
        />
      </div>
    </Shell>
  );
}
