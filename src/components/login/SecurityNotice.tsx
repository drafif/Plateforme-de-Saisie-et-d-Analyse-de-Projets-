import React from 'react';
import { ShieldAlert } from 'lucide-react';

export default function SecurityNotice() {
  return (
    <div className="flex gap-2.5 rounded-[14px] border border-[#F3D7A1] bg-[#FFF8EC] px-3 py-2.5">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E88700]" aria-hidden />
      <p className="text-[12px] leading-relaxed text-[#8A5A12]">
        <strong className="font-bold text-[#C56A00]">Accès Réglementé :</strong>{' '}
        Cet espace est exclusivement réservé au personnel accrédité du MJS. Toute tentative non
        autorisée est enregistrée.
      </p>
    </div>
  );
}
