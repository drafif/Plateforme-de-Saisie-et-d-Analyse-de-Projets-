import React from 'react';
import heroBuilding from '@/img/mjs-ban2.png';

export function TunisianFlagWatermark() {
  return (
    <svg
      className="pointer-events-none absolute -right-[8%] top-[-6%] z-[1] h-[min(560px,68vh)] w-[min(560px,68vh)]"
      viewBox="0 0 200 200"
      aria-hidden
    >
      <circle cx="100" cy="100" r="78" fill="rgba(255,255,255,0.07)" />
      <path
        fill="rgba(255,255,255,0.16)"
        d="M128 28 A 72 72 0 1 0 128 172 A 52 52 0 1 1 128 28 Z"
      />
      <polygon
        fill="rgba(255,255,255,0.2)"
        points="96,62 104,84 128,84 109,98 116,120 96,106 76,120 83,98 64,84 88,84"
      />
    </svg>
  );
}

export function HeroBuildingPhoto() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      <img
        src={heroBuilding}
        alt=""
        className="absolute bottom-[-8%] left-[-6%] h-[78%] w-[125%] max-w-none object-cover object-left opacity-50 mix-blend-luminosity [mask-image:linear-gradient(90deg,transparent_0%,#000_22%,#000_48%,transparent_72%)]"
      />
    </div>
  );
}

export function HeroBottomWaves() {
  return (
    <svg
      className="pointer-events-none absolute bottom-0 left-0 z-[1] h-[34%] w-full"
      viewBox="0 0 1200 360"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        fill="#7A1024"
        opacity="0.55"
        d="M0,210 C180,120 340,250 560,190 C760,136 920,250 1200,170 L1200,360 L0,360 Z"
      />
      <path
        fill="#5C0C1C"
        opacity="0.72"
        d="M0,250 C220,180 420,310 700,230 C900,176 1040,280 1200,230 L1200,360 L0,360 Z"
      />
    </svg>
  );
}

export default function HeroBackgroundLayers() {
  return (
    <>
      <HeroBuildingPhoto />
      <TunisianFlagWatermark />
      <HeroBottomWaves />
    </>
  );
}
