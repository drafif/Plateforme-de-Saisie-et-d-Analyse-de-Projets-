/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatCurrencyTND } from '../../utils/formatCurrencyTND';

function tooltipCategoryLabel(entry: { name?: string; payload?: { name?: string } }): string {
  const fromRow = entry.payload?.name?.trim();
  if (fromRow) return fromRow;
  const seriesName = entry.name?.trim();
  if (seriesName && seriesName !== 'value') return seriesName;
  return 'Inconnu';
}

export function ProjectsCountTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (active && payload && payload.length && payload[0]) {
    const entry = payload[0];
    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg border border-slate-700 shadow-xl text-xs font-sans space-y-1">
        <p className="font-bold text-slate-100">{tooltipCategoryLabel(entry)}</p>
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: entry.payload?.fill || entry.color || '#6366f1'
            }}
          />
          <span className="text-slate-300">
            {entry.payload?.sharePct !== undefined ? (
              <>
                <span className="font-mono text-emerald-400 font-extrabold">{entry.value ?? 0}</span>
                {' projet(s) · '}
                <span className="font-mono text-emerald-400 font-extrabold">{entry.payload.sharePct} %</span>
              </>
            ) : (
              <>
                Nombre de projets :{' '}
                <span className="font-mono text-emerald-400 font-extrabold">{entry.value ?? 0}</span>
              </>
            )}
          </span>
        </div>
      </div>
    );
  }
  return null;
}

export function BudgetTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (active && payload && payload.length && payload[0]) {
    const value = payload[0].value ?? 0;
    const formatted = formatCurrencyTND(value);
    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg border border-slate-700 shadow-xl text-xs font-sans space-y-1">
        <p className="font-bold text-slate-100">{payload[0].name || 'Inconnu'}</p>
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: payload[0].payload?.fill || payload[0].color || '#3b82f6'
            }}
          />
          <span className="text-slate-300">
            Budget: <span className="font-mono text-emerald-400 font-extrabold">{formatted}</span>
          </span>
        </div>
      </div>
    );
  }
  return null;
}
