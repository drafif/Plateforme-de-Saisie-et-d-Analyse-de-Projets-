/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useLayoutEffect, useRef, useState } from 'react';
import { Filter } from 'lucide-react';
import PeriodHelpTooltip from './PeriodHelpTooltip';

export type DashboardTypeFilter = 'all' | 'bilateral' | 'multilateral';

interface StickyFiltersProps {
  periodStartYear: number | '';
  periodEndYear: number | '';
  availableYears: number[];
  endYearOptions: number[];
  activeProjectsCount: number;
  totalProjectsCount: number;
  onPeriodStartChange: (value: string) => void;
  onPeriodEndChange: (value: string) => void;
  onPresetAll: () => void;
  onPresetYear: (year: number) => void;
}

const SELECT_CLASS =
  'text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 cursor-pointer';

export default function StickyFilters({
  periodStartYear,
  periodEndYear,
  availableYears,
  endYearOptions,
  activeProjectsCount,
  totalProjectsCount,
  onPeriodStartChange,
  onPeriodEndChange,
  onPresetAll,
  onPresetYear
}: StickyFiltersProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [customSelected, setCustomSelected] = useState(false);
  const isCustom = customSelected || periodStartYear !== periodEndYear;
  const periodValue = isCustom ? 'custom' : periodStartYear === '' ? 'all' : String(periodStartYear);

  const handlePeriodChange = (value: string) => {
    setCustomSelected(value === 'custom');
    if (value === 'all') onPresetAll();
    else if (value !== 'custom') onPresetYear(Number(value));
  };

  // Expose la hauteur réelle du bandeau pour que le défilement vers la liste ne passe pas dessous
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const docStyle = document.documentElement.style;
    const update = () => docStyle.setProperty('--filters-h', `${root.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(root);
    return () => {
      ro.disconnect();
      docStyle.removeProperty('--filters-h');
    };
  }, []);

  return (
    <div
      ref={rootRef}
      id="dashboard-sticky-filters"
      className="relative md:sticky md:top-[var(--nav-h,0px)] z-30 bg-white/85 backdrop-blur-md border-b border-slate-200 shadow-lg"
    >
      <div className="max-w-[1600px] mx-auto px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="shrink-0 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Filter className="h-4 w-4 text-indigo-600" />
          <span className="font-display">Période</span>
          <select
            value={periodValue}
            onChange={(e) => handlePeriodChange(e.target.value)}
            className={`${SELECT_CLASS} font-semibold`}
          >
            <option value="all">Tout le catalogue</option>
            {availableYears.map((year) => (
              <option key={`sticky-period-${year}`} value={year}>
                {year}
              </option>
            ))}
            <option value="custom">Période personnalisée…</option>
          </select>
        </label>

        {isCustom && (
          <div className="w-full md:w-auto shrink-0 flex items-center gap-3">
            <label className="flex-1 md:flex-none flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              Début
              <select
                value={periodStartYear === '' ? '' : String(periodStartYear)}
                onChange={(e) => onPeriodStartChange(e.target.value)}
                className={`${SELECT_CLASS} w-full md:w-24`}
              >
                <option value="">Toutes</option>
                {availableYears.map((year) => (
                  <option key={`sticky-start-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex-1 md:flex-none flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              Fin
              <select
                value={periodEndYear === '' ? '' : String(periodEndYear)}
                onChange={(e) => onPeriodEndChange(e.target.value)}
                className={`${SELECT_CLASS} w-full md:w-24`}
              >
                <option value="">Toutes</option>
                {endYearOptions.map((year) => (
                  <option key={`sticky-end-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="relative w-full lg:w-auto lg:flex-1 min-w-0 flex items-center gap-3">
          <div className="flex-1 min-w-0 text-[11px] leading-tight text-slate-500">
            Projets ayant au moins un jour, entre leur date de début et leur date de fin, dans la période choisie ; budget total compté.
            <PeriodHelpTooltip />
          </div>
          <span className="shrink-0 whitespace-nowrap bg-indigo-50/60 px-2.5 py-1 rounded-lg border border-indigo-100 text-xs font-mono font-bold text-indigo-700">
            {activeProjectsCount === totalProjectsCount
              ? `${totalProjectsCount} projets`
              : `${activeProjectsCount} / ${totalProjectsCount} projets`}
          </span>
        </div>
      </div>
    </div>
  );
}
