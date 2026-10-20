/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;
  subtitle?: string;
  iconClassName?: string;
  id?: string;
  /** Montant ou détail complet au survol (ex. budget non compact). */
  valueTitle?: string;
  size?: 'default' | 'financial';
}

export default function KPICard({
  title,
  value,
  icon: Icon,
  subtitle,
  iconClassName = 'bg-indigo-50 text-indigo-600',
  id,
  valueTitle,
  size = 'default'
}: KPICardProps) {
  const valueClassName =
    size === 'financial'
      ? 'text-lg sm:text-xl md:text-2xl font-bold font-display text-slate-900 break-words leading-tight'
      : 'text-2xl md:text-3xl font-bold font-display text-slate-900 truncate';

  return (
    <div
      id={id}
      className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-3"
    >
      <div className="space-y-1 min-w-0 flex-1">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">{title}</span>
        <div className={valueClassName} title={valueTitle}>
          {value}
        </div>
        {subtitle && <p className="text-[11px] text-slate-500 mt-1 leading-snug">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-lg shrink-0 ${iconClassName}`}>
        <Icon className="h-6 w-6" />
      </div>
    </div>
  );
}
