import { Link } from "wouter";

export function Navigation() {
  return (
    <header className="fixed top-0 w-full z-50 mix-blend-difference bg-transparent px-4 py-4 md:px-8 md:py-6 flex justify-between items-start pointer-events-none">
      <div className="pointer-events-auto flex flex-col gap-1">
        <Link href="/" className="text-white text-2xl md:text-4xl font-bold tracking-tighter uppercase leading-none hover:text-primary transition-colors duration-300">
          Atlas
        </Link>
        <span className="text-white text-xs md:text-sm font-medium tracking-widest uppercase">Studios</span>
      </div>
      
      <nav className="pointer-events-auto hidden md:flex gap-8 text-sm font-bold tracking-widest uppercase text-white">
        <a href="#films" className="hover:text-primary transition-colors duration-300">Films</a>
        <a href="#manifesto" className="hover:text-primary transition-colors duration-300">About</a>
        <a href="#screenings" className="hover:text-primary transition-colors duration-300">Screenings</a>
      </nav>

      <button className="pointer-events-auto md:hidden text-white uppercase text-xs font-bold tracking-widest">
        Menu
      </button>
    </header>
  );
}
