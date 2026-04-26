import { motion } from "framer-motion";

const RELEASES = [
  {
    id: 1,
    title: "What We Built In The Winter",
    image: "/images/solo-garage.png",
    director: "Marcus Lin",
    date: "SEP 2024",
    runtime: "22 MIN",
    subject: "Solo Founder",
    tagline: "Minus ten degrees. Zero funding. One server."
  },
  {
    id: 2,
    title: "Everything We Couldn't Say",
    image: "/images/couple-team.png",
    director: "Elena Rostova",
    date: "AUG 2024",
    runtime: "18 MIN",
    subject: "Co-founders",
    tagline: "Marriage, millions, and the margins of error."
  },
  {
    id: 3,
    title: "A Quiet Kind Of Ambition",
    image: "/images/immigrant-entrepreneur.png",
    director: "David Kim",
    date: "JUL 2024",
    runtime: "31 MIN",
    subject: "Immigrant",
    tagline: "Building an empire without making a sound."
  },
  {
    id: 4,
    title: "Four Years Of No",
    image: "/images/failed-publicly.png",
    director: "Anita Patel",
    date: "JUN 2024",
    runtime: "12 MIN",
    subject: "Rebound",
    tagline: "The anatomy of a very public failure."
  },
  {
    id: 5,
    title: "The Second Act",
    image: "/images/second-act.png",
    director: "James Thorne",
    date: "MAY 2024",
    runtime: "26 MIN",
    subject: "Veteran",
    tagline: "You can't sell the company twice."
  }
];

export function ReleasesGrid() {
  return (
    <section className="w-full bg-black px-4 py-16 md:px-8 md:py-24">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex justify-between items-end mb-12 border-b border-white/10 pb-8">
          <h2 className="text-white font-bold text-4xl md:text-6xl tracking-tighter uppercase">
            The<br />Catalog
          </h2>
          <button className="text-primary font-bold uppercase tracking-widest text-sm hover:text-white transition-colors duration-300">
            View All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-16">
          {RELEASES.map((release, i) => (
            <motion.div 
              key={release.id}
              className="group cursor-pointer flex flex-col"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900 border border-white/10 mb-4">
                <img 
                  src={release.image} 
                  alt={release.title} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100 grayscale group-hover:grayscale-0"
                />
                
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                  <p className="text-white text-sm font-medium italic">"{release.tagline}"</p>
                </div>
              </div>

              <div className="flex justify-between items-start mb-2">
                <h3 className="text-white font-bold text-2xl uppercase tracking-tighter leading-none group-hover:text-primary transition-colors max-w-[80%]">
                  {release.title}
                </h3>
                <span className="text-white/50 text-xs font-bold tracking-widest">{release.date}</span>
              </div>
              
              <div className="flex items-center gap-4 text-xs font-bold tracking-widest uppercase text-white/50 mt-auto">
                <span>{release.director}</span>
                <span className="w-1 h-1 bg-primary rounded-none"></span>
                <span>{release.runtime}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
