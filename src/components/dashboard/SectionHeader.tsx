/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  description?: string;
  icon: LucideIcon;
  accentClassName?: string;
}

export default function SectionHeader({
  title,
  description,
  icon: Icon,
  accentClassName = 'text-indigo-600'
}: SectionHeaderProps) {
  return (
    <div className="space-y-1 border-b-2 border-slate-200 pb-4 mb-1">
      <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 font-display">
        <Icon className={`h-5 w-5 ${accentClassName}`} />
        <span>{title}</span>
      </h2>
      {description && <p className="text-xs text-slate-500">{description}</p>}
    </div>
  );
}
