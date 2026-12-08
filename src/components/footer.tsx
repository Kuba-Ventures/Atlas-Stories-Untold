import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-white px-5 pb-8 pt-20 text-black md:px-10">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col justify-between gap-12 border-b border-black/20 pb-16 md:flex-row">
          <div>
            <h2 className="font-display text-6xl leading-none md:text-8xl">Atlas Studios</h2>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-black/60">
              Studio craft for the people building what comes next.
            </p>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <p className="eyebrow text-black/50">Keep exploring</p>
            <Link href="/#approach" className="text-lg transition-colors hover:text-primary">The approach</Link>
            <Link href="/#process" className="text-lg transition-colors hover:text-primary">The process</Link>
            <Link href="/#conversation" className="text-lg transition-colors hover:text-primary">Start a story</Link>
            <Link href="/account" className="text-lg transition-colors hover:text-primary">Your account</Link>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 pt-6 text-black/50 md:flex-row">
          <p className="eyebrow">© {new Date().getFullYear()} Atlas Studios</p>
          <p className="eyebrow">Human direction / considered tools / real stories</p>
        </div>
      </div>
    </footer>
  );
}
