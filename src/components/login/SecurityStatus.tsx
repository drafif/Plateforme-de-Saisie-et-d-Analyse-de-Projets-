import React from 'react';
import { Lock } from 'lucide-react';

export default function SecurityStatus() {
  return (
    <div className="flex items-center gap-2 text-[13px] font-medium text-[#71829C]">
      <Lock className="h-4 w-4" strokeWidth={2} aria-hidden />
      <span>Chiffrement SSL 256-bit</span>
    </div>
  );
}
