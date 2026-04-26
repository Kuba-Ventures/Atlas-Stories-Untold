import { motion } from "framer-motion";

export function Hero() {
  return (
    <section className="relative w-full h-[100dvh] bg-black overflow-hidden flex flex-col justify-end pb-12 md:pb-24 px-4 md:px-8">
      <div className="absolute inset-0 z-0">
        <img 
          src="/images/hero-abstract.png" 
          alt="Atlas holding up the world" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-black/30"></div>
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="text-primary font-bold tracking-[0.2em] uppercase text-xs md:text-sm mb-4">A Film Studio For Builders</p>
          <h1 className="text-white font-bold text-5xl md:text-8xl lg:text-[10rem] leading-[0.85] tracking-tighter uppercase max-w-5xl">
            Every<br />
            Founder<br />
            <span className="text-primary">Has A Story</span>
          </h1>
          <p className="text-white/70 text-lg md:text-2xl mt-8 max-w-xl font-medium tracking-tight">
            Cinematic, documentary-style content about the people who build things. 
            The obsessive, the unlikely, the ones who don't quit.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
