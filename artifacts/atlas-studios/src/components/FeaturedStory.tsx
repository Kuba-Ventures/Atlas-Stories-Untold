import { motion } from "framer-motion";

export function FeaturedStory() {
  return (
    <section className="w-full bg-black px-4 py-24 md:px-8 md:py-32" id="films">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-8 md:gap-16 items-center">
        <motion.div 
          className="w-full md:w-1/2"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="relative aspect-[3/4] w-full max-w-md mx-auto group overflow-hidden bg-zinc-900 border border-white/10">
            <img 
              src="/images/vint-qsbs.png" 
              alt="Sour Grapes To Sweet Deductions" 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
              <button className="bg-primary text-black font-bold uppercase tracking-widest text-sm px-8 py-3 hover:bg-white transition-colors duration-300">
                Play Trailer
              </button>
            </div>
            
            <div className="absolute top-4 left-4 flex gap-2">
              <span className="bg-black/80 backdrop-blur-sm text-white text-xs font-bold px-2 py-1 uppercase tracking-widest border border-white/20">PREMIERE</span>
            </div>
          </div>
        </motion.div>

        <motion.div 
          className="w-full md:w-1/2 flex flex-col"
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
        >
          <p className="text-primary font-bold tracking-[0.2em] uppercase text-sm mb-4">Now Screening</p>
          <h2 className="text-white font-bold text-5xl md:text-7xl leading-[0.9] tracking-tighter uppercase mb-6">
            Sour Grapes To<br />Sweet Deductions
          </h2>
          
          <div className="grid grid-cols-2 gap-y-4 gap-x-8 mb-8 text-sm md:text-base border-y border-white/10 py-6">
            <div>
              <p className="text-white/50 uppercase tracking-widest text-xs font-bold mb-1">Director</p>
              <p className="text-white font-medium uppercase">Atlas Studios</p>
            </div>
            <div>
              <p className="text-white/50 uppercase tracking-widest text-xs font-bold mb-1">Runtime</p>
              <p className="text-white font-medium uppercase">34 MIN</p>
            </div>
            <div>
              <p className="text-white/50 uppercase tracking-widest text-xs font-bold mb-1">Subject</p>
              <p className="text-white font-medium uppercase">Vint / QSBS Rollover</p>
            </div>
            <div>
              <p className="text-white/50 uppercase tracking-widest text-xs font-bold mb-1">Release</p>
              <p className="text-white font-medium uppercase">APR 2026</p>
            </div>
          </div>

          <p className="text-white/70 text-lg leading-relaxed mb-8 max-w-lg">
            The Story of Vint and QSBS Rollover. An intimate look at how a wine investment platform turned a souring market into a tax strategy worth telling — and what it took to find the sweetness in the deduction.
          </p>

          <div className="flex flex-wrap gap-4">
            <button className="bg-white text-black font-bold uppercase tracking-widest text-sm px-8 py-4 hover:bg-primary transition-colors duration-300">
              Watch Film
            </button>
            <button className="bg-transparent border border-white/30 text-white font-bold uppercase tracking-widest text-sm px-8 py-4 hover:bg-white/10 transition-colors duration-300">
              Behind The Scenes
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
