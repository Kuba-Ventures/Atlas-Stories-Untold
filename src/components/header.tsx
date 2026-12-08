"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

export function Header({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/#approach", label: "Approach" },
    { href: "/#process", label: "Process" },
    signedIn ? { href: "/account", label: "Your account" } : { href: "/login", label: "Sign in" },
  ];
  return (
    <header className="fixed top-0 left-0 right-0 z-[70] mix-blend-difference px-5 py-5 md:px-10 md:py-7">
      <div className="mx-auto flex max-w-[1440px] items-start justify-between">
        <Link href="/" className="group flex items-baseline gap-2 text-white">
          <span className="font-display text-3xl leading-none tracking-tight md:text-4xl">Atlas</span>
          <span className="eyebrow text-white/75">Studios</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="eyebrow text-white/75 transition-opacity hover:opacity-60">
              {l.label}
            </Link>
          ))}
          <Link
            href={signedIn ? "/start" : "/#conversation"}
            className="group flex items-center gap-2 border border-white/50 px-4 py-2 text-white transition-opacity hover:opacity-60"
          >
            <span className="eyebrow">Start a story</span>
            <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden />
          </Link>
        </nav>
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 border border-white/50 px-3 py-2 text-white md:hidden"
        >
          <span className="eyebrow">{open ? "Close" : "Menu"}</span>
          {open ? <X size={15} aria-hidden /> : <Menu size={15} aria-hidden />}
        </button>
      </div>
      {open && (
        <nav className="mt-6 flex flex-col gap-5 border-t border-white/30 pt-6 md:hidden" aria-label="Mobile navigation">
          {[...links, { href: signedIn ? "/start" : "/#conversation", label: "Start a story" }].map((l) => (
            <Link key={l.label} href={l.href} onClick={() => setOpen(false)} className="eyebrow text-white">
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
