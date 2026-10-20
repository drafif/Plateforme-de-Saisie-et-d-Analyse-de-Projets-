import React from 'react';
import { CircleHelp, Headset } from 'lucide-react';

export default function HeroFooter() {
  return (
    <footer className="flex flex-col gap-3 border-t border-white/15 pt-4 text-[12px] text-white/70 sm:flex-row sm:items-center sm:justify-between">
      <p>© 2026 MJS Tunisie. Tous droits réservés.</p>
      <nav className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Ressources institutionnelles">
        <a
          href="#"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={(event) => event.preventDefault()}
        >
          <CircleHelp className="h-3.5 w-3.5" aria-hidden />
          Guide d&apos;utilisation
        </a>
        <span className="hidden h-3 w-px bg-white/25 sm:inline" aria-hidden />
        <a
          href="#"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={(event) => event.preventDefault()}
        >
          <Headset className="h-3.5 w-3.5" aria-hidden />
          Support technique
        </a>
      </nav>
    </footer>
  );
}
