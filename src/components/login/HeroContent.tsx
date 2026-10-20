import React from 'react';
import { BarChart3 } from 'lucide-react';
import StatisticsCards from './StatisticsCards';

export default function HeroContent() {
  return (
    <div className="w-full max-w-[560px]">
      <div className="flex items-center gap-2 text-white/85">
        <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] sm:text-[12px]">
          Plateforme Nationale Unifiée
        </p>
      </div>

      <h1 className="mt-3 text-[clamp(1.85rem,4.6vh,3.35rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-white">
        Outil National de
        <br />
        Suivi &amp; Reporting
      </h1>

      <p className="mt-3 max-w-[520px] text-[13px] leading-relaxed text-white/85 sm:text-[15px] sm:leading-[1.55]">
        Système d&apos;information décisionnel centralisé pour le pilotage, l&apos;évaluation des
        indicateurs de performance et le suivi stratégique des projets de coopération internationale.
      </p>

      <div className="mt-[clamp(1rem,2.4vh,2rem)]">
        <StatisticsCards />
      </div>
    </div>
  );
}
