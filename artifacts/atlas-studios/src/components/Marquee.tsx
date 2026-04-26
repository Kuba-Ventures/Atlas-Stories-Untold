import { motion } from "framer-motion";

export function Marquee() {
  return (
    <div className="w-full bg-primary overflow-hidden py-3 md:py-4 border-y border-white/20">
      <div className="flex whitespace-nowrap">
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 15 }}
          className="flex items-center"
        >
          {[...Array(10)].map((_, i) => (
            <div key={i} className="flex items-center">
              <span className="text-black font-bold text-xl md:text-3xl uppercase tracking-tighter mx-4 md:mx-8">
                WORTH A CINEMATIC CLOSE-UP
              </span>
              <span className="text-black text-xs md:text-sm">✦</span>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
