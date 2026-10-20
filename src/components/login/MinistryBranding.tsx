import React from 'react';
import ministryLogo from '@/img/logoV2.png';

export default function MinistryBranding() {
  return (
    <header className="inline-flex max-w-full items-center rounded-2xl bg-white px-2.5 py-1.5 shadow-[0_10px_30px_rgba(40,0,12,0.18)]">
      <img
        src={ministryLogo}
        alt="وزارة الشباب والرياضة — Ministère de la Jeunesse et des Sports"
        className="h-[clamp(64px,9vh,92px)] w-auto object-contain"
        decoding="async"
      />
    </header>
  );
}
