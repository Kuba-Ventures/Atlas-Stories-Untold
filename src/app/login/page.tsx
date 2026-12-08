import { Shell } from "@/components/shell";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in | Atlas Studios" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account";
  const linkError = sp.error === "link";
  return (
    <Shell signedIn={false} dark>
      <div className="grid gap-14 md:grid-cols-[.9fr_1.1fr] md:gap-24">
        <div>
          <p className="eyebrow text-primary">Your account</p>
          <h1 className="mt-6 font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl">Welcome back.</h1>
          <p className="mt-7 max-w-sm text-base leading-relaxed text-white/70">
            Sign in to see your preview film and everything you&apos;ve shared with us.
          </p>
        </div>
        <div className="md:pt-8">
          {linkError && (
            <p role="alert" className="mb-6 border border-primary/60 p-4 text-sm text-white">
              That link has expired or was already used. Sign in below, or create your account again from the homepage.
            </p>
          )}
          <LoginForm next={next} />
        </div>
      </div>
    </Shell>
  );
}
