/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export interface HorizontalPillBarChartItem {
  name: string;
  value: number;
  formattedValue: string;
  color?: string;
}

interface HorizontalPillBarChartProps {
  items: HorizontalPillBarChartItem[];
  emptyMessage?: string;
  initialLimit?: number;
}

export default function HorizontalPillBarChart({
  items,
  emptyMessage = 'Aucune donnée.',
  initialLimit = 8
}: HorizontalPillBarChartProps) {
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-8">{emptyMessage}</p>;
  }

  const max = Math.max(...items.map((i) => i.value), 1);
  const hasMore = items.length > initialLimit;
  const visibleItems = hasMore && !expanded ? items.slice(0, initialLimit) : items;

  return (
    <div>
      <ul className="space-y-3 md:space-y-3.5">
        {visibleItems.map((item, index) => {
          const pct = Math.round((item.value / max) * 100);
          const color = item.color ?? '#3b82f6';
          return (
            <li
              key={index}
              className="hover:bg-slate-50/80 rounded-lg px-1 -mx-1 transition-colors"
              title={`${item.name} : ${item.formattedValue}`}
            >
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-xs text-slate-700 leading-tight pr-2 min-w-0 flex-1 line-clamp-2">
                  {item.name}
                </span>
                <span className="text-xs font-semibold text-slate-900 shrink-0">{item.formattedValue}</span>
              </div>
              <div className="w-full h-2.5 md:h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, minWidth: '6px', backgroundColor: color }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-3 flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Réduire
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Voir tout ({items.length})
            </>
          )}
        </button>
      )}
    </div>
  );
}
