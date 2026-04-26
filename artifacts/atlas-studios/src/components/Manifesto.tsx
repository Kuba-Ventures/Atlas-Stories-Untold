import { motion } from "framer-motion";

export function Manifesto() {
  return (
    <section className="w-full bg-white px-4 py-24 md:px-8 md:py-40" id="manifesto">
      <div className="max-w-5xl mx-auto text-center flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mb-12"
        >
          <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary mx-auto">
            <path d="M30 0L33.5 26.5L60 30L33.5 33.5L30 60L26.5 33.5L0 30L26.5 26.5L30 0Z" fill="currentColor"/>
          </svg>
        </motion.div>

        <motion.h2 
          className="text-black font-bold text-4xl sm:text-5xl md:text-7xl lg:text-8xl leading-[0.9] tracking-tighter uppercase"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          Business is brutal. <br />
          <span className="text-transparent" style={{ WebkitTextStroke: "1px black" }}>It deserves better</span><br />
          than a blog post.
        </motion.h2>

        <motion.div 
          className="mt-12 md:mt-20 flex flex-col md:flex-row gap-8 md:gap-16 text-left max-w-4xl"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <p className="text-black/80 text-lg md:text-xl font-medium leading-relaxed flex-1">
            We are tired of the polished SaaS aesthetics, the sterile corporate headshots, and the predictable PR narratives. The act of creating something from nothing is violent, obsessive, and deeply human.
          </p>
          <p className="text-black/80 text-lg md:text-xl font-medium leading-relaxed flex-1">
            Atlas Studios exists to treat founders like artists. We document the messy middles, the garage winters, and the public failures with cinematic reverence. No fluff. No emojis. Just the work.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
