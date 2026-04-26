import { motion } from "framer-motion";

export function Hero() {
  return (
    <section className="relative w-full h-[100dvh] bg-white overflow-hidden flex flex-col justify-end pb-12 md:pb-24 px-4 md:px-8">
      <div className="absolute inset-0 z-0">
        <img 
          src="/images/hero-abstract.png" 
          alt="Atlas holding up the world" 
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/30 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 md:via-white/70 to-transparent"></div>
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <p className="text-primary font-bold tracking-[0.2em] uppercase text-xs md:text-sm mb-4">A Film Studio For Builders</p>
          <h1 className="text-black font-bold text-5xl md:text-7xl lg:text-8xl leading-[0.9] tracking-tighter uppercase">
            Every<br />
            Founder<br />
            <span className="text-primary">Has A Story</span>
          </h1>
          <p className="text-black/70 text-base md:text-lg mt-6 max-w-md font-medium tracking-tight">
            Cinematic, documentary-style content about the people who build things. 
            The obsessive, the unlikely, the ones who don't quit.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
