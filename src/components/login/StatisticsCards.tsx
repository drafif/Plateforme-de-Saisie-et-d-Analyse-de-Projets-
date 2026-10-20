import React from 'react';
import { LOGIN_DEMO_STATS } from './loginStats';

export default function StatisticsCards() {
  return (
    <div className="grid grid-cols-1 gap-2.5 min-[520px]:grid-cols-3">
      {LOGIN_DEMO_STATS.map(({ value, label, icon: Icon, valueClassName }) => (
        <div
          key={label}
          className="flex min-h-[72px] items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] px-3 py-2.5 backdrop-blur-[2px]"
        >
          <Icon className="h-6 w-6 shrink-0 text-white/90" strokeWidth={1.6} aria-hidden />
          <div className="min-w-0">
            <p className={`text-[22px] font-extrabold leading-none tracking-tight ${valueClassName ?? 'text-white'}`}>
              {value}
            </p>
            <p className="mt-1 text-[11px] font-medium leading-tight text-white/75">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
