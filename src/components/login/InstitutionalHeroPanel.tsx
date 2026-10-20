import React from 'react';
import MinistryBranding from './MinistryBranding';
import InstitutionalBadge from './InstitutionalBadge';
import HeroContent from './HeroContent';
import HeroFooter from './HeroFooter';
import HeroBackgroundLayers from './HeroBackgroundLayers';

export default function InstitutionalHeroPanel() {
  return (
    <section
      className="relative z-10 flex min-h-[460px] w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#5E0B1C] via-[#8E122C] to-[#C2183B] lg:absolute lg:inset-y-0 lg:left-0 lg:h-full lg:min-h-0 lg:w-[66%] lg:[clip-path:polygon(0_0,84%_0,100%_100%,0_100%)]"
      aria-label="Présentation institutionnelle"
    >
      <HeroBackgroundLayers />
      <div className="absolute inset-0 bg-gradient-to-r from-[#6E1024]/80 via-[#8E122C]/55 to-[#8E122C]/25" aria-hidden />

      <div className="relative z-20 flex h-full min-h-0 flex-col justify-between px-6 py-6 sm:px-10 lg:px-[4.5%] lg:py-[clamp(1.25rem,3vh,2.5rem)]">
        <div className="shrink-0">
          <MinistryBranding />
          <div className="mt-4">
            <InstitutionalBadge />
          </div>
        </div>

        <div className="py-6 lg:py-4">
          <HeroContent />
        </div>

        <HeroFooter />
      </div>
    </section>
  );
}
