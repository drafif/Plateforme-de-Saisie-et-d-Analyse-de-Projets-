import React from 'react';
import { Globe2 } from 'lucide-react';

export default function InstitutionalBadge() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 backdrop-blur-sm">
      <Globe2 className="h-3.5 w-3.5 shrink-0 text-white" strokeWidth={1.75} aria-hidden />
      <span className="text-[12px] font-medium tracking-wide text-white sm:text-[13px]">
        Bureau de Coopération Internationale
      </span>
    </div>
  );
}
