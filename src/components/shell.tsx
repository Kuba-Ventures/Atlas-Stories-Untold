import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export function Shell({ children, signedIn, dark = false }: { children: ReactNode; signedIn: boolean; dark?: boolean }) {
  return (
    <main className={`noise min-h-[100dvh] w-full overflow-hidden ${dark ? "bg-black text-white" : "bg-white text-black"}`}>
      <Header signedIn={signedIn} />
      <div className="px-5 pb-24 pt-32 md:px-10 md:pt-40">
        <div className="mx-auto max-w-[1440px]">{children}</div>
      </div>
      <Footer />
    </main>
  );
}
