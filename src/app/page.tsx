import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, CircleDashed, Compass, Film, WandSparkles } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Reveal } from "@/components/reveal";
import { ConversationForm } from "@/components/conversation-form";
import { getUser } from "@/lib/supabase/server";

const arrow = (size = 16) => (
  <ArrowUpRight size={size} strokeWidth={1.5} aria-hidden className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
);

const steps = [
  {
    n: "01",
    Icon: Compass,
    title: "Share your purpose",
    body: "We start with the conviction beneath the company: the tension, belief, or personal reason that made building feel necessary.",
  },
  {
    n: "02",
    Icon: Film,
    title: "Build the world",
    body: "We turn what makes your business different into scenes of the future you're building: your restaurant full of guests, your community coming together, or your product brought to life before it's built.",
  },
  {
    n: "03",
    Icon: WandSparkles,
    title: "Make it real",
    body: "Atlas Studios pairs focused creative direction with an AI-enabled studio to turn your brief into high-quality footage. Start promoting your company and building excitement before the business is fully formed.",
  },
];

export default async function Home() {
  const user = await getUser();
  const signedIn = Boolean(user);

  return (
    <main className="noise min-h-[100dvh] w-full overflow-hidden bg-white text-black">
      <Header signedIn={signedIn} />

      <section className="relative flex min-h-[100dvh] w-full flex-col justify-end overflow-hidden bg-white px-5 pb-12 pt-32 text-black md:px-10 md:pb-20">
        <div className="absolute inset-0">
          <Image src="/images/hero-abstract.webp" alt="A figure holding a world above its shoulders" fill priority sizes="100vw"
            className="object-cover object-[68%_center] md:object-[72%_center]" />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/10 md:via-white/70 md:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white via-white/90 to-transparent" />
        </div>
        <div className="absolute bottom-7 left-5 right-5 top-28 border-l border-black/15 md:left-10 md:right-10" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px]">
          <Reveal className="max-w-3xl text-left">
            <p className="eyebrow mb-6 text-primary">01 / The premise</p>
            <h1 className="font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl lg:text-[7rem]">
              Your story.
              <br />
              <em className="text-primary">Brought to life.</em>
            </h1>
            <div className="mt-8 flex max-w-xl flex-col gap-7 md:mt-10">
              <p className="max-w-xl text-base leading-relaxed text-black/70 md:text-lg">
                Whether you’re bringing a new idea to life or growing a business that deserves more attention, Atlas Studios turns your
                vision into affordable, high-quality films. You don’t need a library of footage to start building a compelling presence
                for your brand.
              </p>
              <Link href="/#conversation" className="group inline-flex shrink-0 items-center gap-3 self-start border-b border-primary pb-2 text-primary">
                <span className="eyebrow">Get your free preview film</span>
                {arrow(17)}
              </Link>
            </div>
          </Reveal>
          <div className="mt-20 flex items-center justify-end border-t border-black/20 pt-4 md:mt-28">
            <Link href="/#approach" className="flex items-center gap-2 text-black/60 transition-colors hover:text-black">
              <span className="eyebrow">Scroll to explore</span>
              <ArrowDown size={15} strokeWidth={1.5} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section id="approach" className="relative overflow-hidden border-t border-black/10 bg-white px-5 py-24 text-black md:px-10 md:py-36">
        <div className="mx-auto max-w-[1440px]">
          <Reveal>
            <p className="eyebrow text-primary">02 / The approach</p>
            <h2 className="mt-6 text-left font-display text-5xl leading-[.95] tracking-[-.03em] md:text-8xl">
              Make your vision
              <br />a <em className="text-primary">reality.</em>
            </h2>
            <div className="mt-10 flex max-w-2xl flex-col gap-7 border-t border-black/20 pt-7 text-left md:flex-row md:gap-14">
              <p className="text-lg leading-relaxed md:text-xl">
                Give people a glimpse of the future you&apos;re building. We help founders turn their vision into a vivid story that customers,
                teams, and investors can see themselves being part of.
              </p>
              <Link href="/#process" className="group flex shrink-0 items-start gap-2 self-start border-b border-black pb-2 text-sm font-semibold">
                See how we work
                {arrow()}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="process" className="bg-black px-5 py-24 text-white md:px-10 md:py-36">
        <div className="mx-auto max-w-[1440px]">
          <div>
            <p className="eyebrow text-primary">03 / The process</p>
            <h2 className="mt-6 max-w-4xl font-display text-5xl leading-[.94] tracking-[-.03em] md:text-8xl">
              Storytelling,
              <br />
              <em className="text-primary">without the film crew.</em>
            </h2>
          </div>
          <div className="mt-20 grid border-t border-white/20 md:grid-cols-3">
            {steps.map(({ n, Icon, title, body }, i) => (
              <Reveal key={n} delay={i * 120}
                className="border-b border-white/20 py-8 md:border-b-0 md:border-r md:px-8 md:py-10 md:first:pl-0 md:last:border-r-0">
                <article>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-ui text-xs text-primary">{n}</span>
                    <Icon size={22} strokeWidth={1.2} className="text-primary" aria-hidden />
                  </div>
                  <h3 className="mt-16 font-display text-4xl md:text-5xl">{title}</h3>
                  <p className="mt-5 max-w-sm text-base leading-relaxed text-white/70">{body}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Link href="/#conversation" className="group mt-14 inline-flex items-center gap-3 border-b border-primary pb-2 text-primary">
            <span className="eyebrow">Bring us the raw version</span>
            {arrow()}
          </Link>
        </div>
      </section>

      <section className="rule-grid border-t border-black/10 bg-white px-5 py-24 text-black md:px-10 md:py-32">
        <div className="mx-auto grid max-w-[1440px] gap-14 md:grid-cols-[1fr_1fr] md:gap-24">
          <div>
            <p className="eyebrow text-primary">04 / The studio, rethought</p>
            <h2 className="mt-6 font-display text-5xl leading-[.94] tracking-[-.03em] md:text-7xl">
              More access.
              <br />
              <em className="text-primary">No less authorship.</em>
            </h2>
          </div>
          <Reveal className="md:pt-10">
            <p className="max-w-xl text-lg leading-relaxed text-black/70 md:text-xl">
              Traditional studio production can put cinematic storytelling out of reach for an early team. Atlas Studios combines experienced
              creative direction with an AI-enabled production workflow to make the path more focused, flexible, and achievable.
            </p>
            <div className="mt-10 border-t border-black/20">
              {[
                [Check, "The founder remains the creative north star."],
                [CircleDashed, "AI helps us explore, organize, and move with care."],
                [Check, "Every final choice is shaped by a human team."],
              ].map(([Icon, text]) => {
                const I = Icon as typeof Check;
                return (
                  <div key={text as string} className="flex items-center gap-4 border-b border-black/20 py-5">
                    <I size={18} strokeWidth={1.5} className="shrink-0 text-primary" aria-hidden />
                    <span className="text-sm md:text-base">{text as string}</span>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      <section id="conversation" className="scroll-mt-24 bg-black px-5 py-24 text-white md:px-10 md:py-36">
        <div className="mx-auto grid max-w-[1440px] gap-14 md:grid-cols-[.9fr_1.1fr] md:gap-24">
          <div>
            <p className="eyebrow text-primary">05 / Begin here</p>
            <h2 className="mt-6 max-w-xl font-display text-6xl leading-[.88] tracking-[-.04em] md:text-8xl">
              Start with the part you can&apos;t stop thinking about.
            </h2>
            <p className="mt-7 max-w-sm text-base leading-relaxed text-white/70">
              Share the rough version. The sentence, belief, or future your company is trying to make real. Create an account and we&apos;ll
              research your company and make you a short preview film, free.
            </p>
          </div>
          <div className="md:pt-8">
            <ConversationForm signedIn={signedIn} />
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
