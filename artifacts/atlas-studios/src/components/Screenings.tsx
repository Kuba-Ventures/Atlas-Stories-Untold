import { motion } from "framer-motion";

export function Screenings() {
  return (
    <section className="w-full bg-black px-4 py-24 md:px-8 md:py-32 relative overflow-hidden" id="screenings">
      <div className="absolute inset-0 z-0">
        <img 
          src="/images/screening-room.png" 
          alt="Screening room" 
          className="w-full h-full object-cover opacity-30 grayscale"
        />
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        <h2 className="text-white font-bold text-4xl md:text-6xl tracking-tighter uppercase mb-16 text-center">
          Upcoming Screenings
        </h2>

        <div className="flex flex-col border-t border-white/20">
          {[
            { city: "San Francisco", venue: "The Roxie", date: "NOV 12", status: "SOLD OUT" },
            { city: "New York", venue: "Metrograph", date: "NOV 18", status: "TICKETS" },
            { city: "London", venue: "Film Forum", date: "DEC 04", status: "TICKETS" },
            { city: "Berlin", venue: "BFI Southbank", date: "DEC 12", status: "WAITLIST" }
          ].map((screening, i) => (
            <motion.div 
              key={i}
              className="flex flex-col md:flex-row items-start md:items-center justify-between py-8 border-b border-white/20 group hover:bg-white/5 transition-colors px-4 -mx-4"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-12 mb-4 md:mb-0">
                <span className="text-primary font-bold tracking-widest uppercase w-24 text-sm">{screening.date}</span>
                <div>
                  <h3 className="text-white font-bold text-3xl uppercase tracking-tighter">{screening.city}</h3>
                  <p className="text-white/50 text-sm tracking-widest uppercase mt-1">{screening.venue}</p>
                </div>
              </div>
              
              <button 
                className={`border border-white/30 text-white font-bold uppercase tracking-widest text-xs px-6 py-3 transition-colors duration-300 ${
                  screening.status === "SOLD OUT" 
                    ? "opacity-50 cursor-not-allowed" 
                    : "hover:bg-primary hover:border-primary hover:text-black"
                }`}
                disabled={screening.status === "SOLD OUT"}
              >
                {screening.status}
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
