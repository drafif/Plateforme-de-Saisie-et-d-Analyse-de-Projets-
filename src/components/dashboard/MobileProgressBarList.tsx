import React from 'react';

export interface MobileProgressBarItem {
  name: string;
  value: number;
  formattedValue: string;
  color?: string;
}

interface MobileProgressBarListProps {
  items: MobileProgressBarItem[];
  emptyMessage?: string;
}

export default function MobileProgressBarList({
  items,
  emptyMessage = 'Aucune donnée.'
}: MobileProgressBarListProps) {
  if (items.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-8">{emptyMessage}</p>;
  }
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3 md:space-y-3.5">
      {items.map((item, index) => {
        const pct = Math.round((item.value / max) * 100);
        const color = item.color ?? '#3b82f6';
        return (
          <li
            key={index}
            className="hover:bg-slate-50/80 rounded-lg px-1 -mx-1 transition-colors"
            title={`${item.name} : ${item.formattedValue}`}
          >
            <div className="flex justify-between items-baseline mb-1">
              <span className="text-xs text-slate-700 leading-tight pr-2 min-w-0 flex-1 truncate">
                {item.name}
              </span>
              <span className="text-xs font-semibold text-slate-900 shrink-0">{item.formattedValue}</span>
            </div>
            <div className="w-full h-2.5 md:h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
