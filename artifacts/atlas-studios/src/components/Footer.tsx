export function Footer() {
  return (
    <footer className="w-full bg-black pt-24 pb-8 px-4 md:px-8 border-t border-white/10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-12 mb-24">
        <div>
          <h2 className="text-white text-4xl md:text-6xl font-bold tracking-tighter uppercase leading-none mb-2">
            Atlas<br />
            <span className="text-primary">Studios</span>
          </h2>
          <p className="text-white/50 text-sm tracking-widest uppercase mt-4 max-w-xs">
            Every founder has a story worth telling.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-12 text-sm font-bold tracking-widest uppercase">
          <div className="flex flex-col gap-4">
            <h4 className="text-white/40 mb-2">Studio</h4>
            <a href="#" className="text-white hover:text-primary transition-colors">Films</a>
            <a href="#" className="text-white hover:text-primary transition-colors">Directors</a>
            <a href="#" className="text-white hover:text-primary transition-colors">Screenings</a>
          </div>
          <div className="flex flex-col gap-4">
            <h4 className="text-white/40 mb-2">Info</h4>
            <a href="#" className="text-white hover:text-primary transition-colors">About</a>
            <a href="#" className="text-white hover:text-primary transition-colors">Submit Story</a>
            <a href="#" className="text-white hover:text-primary transition-colors">Press</a>
          </div>
          <div className="flex flex-col gap-4 col-span-2 md:col-span-1">
            <h4 className="text-white/40 mb-2">Connect</h4>
            <a href="#" className="text-white hover:text-primary transition-colors">Twitter / X</a>
            <a href="#" className="text-white hover:text-primary transition-colors">Instagram</a>
            <a href="#" className="text-white hover:text-primary transition-colors">Letterboxd</a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center pt-8 border-t border-white/10 text-xs font-bold tracking-widest uppercase text-white/30">
        <p>&copy; {new Date().getFullYear()} ATLAS STUDIOS LLC</p>
        <div className="flex gap-4 mt-4 md:mt-0">
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Terms</a>
        </div>
      </div>
    </footer>
  );
}
