/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Calendar, Filter } from 'lucide-react';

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
  isPresetActive: (startYear: number | '', endYear: number | '') => boolean;
}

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
  onPresetYear,
  isPresetActive
}: StickyFiltersProps) {
  return (
    <div
      id="dashboard-sticky-filters"
      className="md:sticky z-30 bg-white/85 backdrop-blur-md border-b border-slate-200 shadow-lg"
      style={{ top: 'var(--nav-h, 0px)' }}
    >
      <div className="max-w-[1600px] mx-auto px-4 py-3 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Filter className="h-4 w-4 text-indigo-600" />
            <span className="font-display">Filtres globaux du tableau de bord</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-1">Préréglages :</span>
            <button
              type="button"
              onClick={onPresetAll}
              className={`px-3 py-1 text-[10px] font-bold rounded-md border cursor-pointer transition-all ${
                isPresetActive('', '')
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              Tout le catalogue
            </button>
            {availableYears.map((year) => (
              <button
                key={`sticky-preset-${year}`}
                type="button"
                onClick={() => onPresetYear(year)}
                className={`px-3 py-1 text-[10px] font-bold rounded-md border cursor-pointer transition-all ${
                  isPresetActive(year, year)
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3 space-y-1">
            <span className="block text-xs font-semibold text-slate-700">Année de début</span>
            <div className="relative">
              <select
                value={periodStartYear === '' ? '' : String(periodStartYear)}
                onChange={(e) => onPeriodStartChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-9 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 appearance-none cursor-pointer"
              >
                <option value="">Toutes</option>
                {availableYears.map((year) => (
                  <option key={`sticky-start-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <Calendar className="absolute right-2.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1">
            <span className="block text-xs font-semibold text-slate-700">Année de fin</span>
            <div className="relative">
              <select
                value={periodEndYear === '' ? '' : String(periodEndYear)}
                onChange={(e) => onPeriodEndChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-9 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 appearance-none cursor-pointer"
              >
                <option value="">Toutes</option>
                {endYearOptions.map((year) => (
                  <option key={`sticky-end-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <Calendar className="absolute right-2.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="lg:col-span-6 bg-indigo-50/60 p-2.5 rounded-lg border border-indigo-100 text-center">
            <span className="text-[10px] text-indigo-950 font-bold uppercase tracking-wider block">Période KPI</span>
            <span className="text-xs font-mono font-bold text-indigo-700">
              {activeProjectsCount === totalProjectsCount
                ? `${totalProjectsCount} projets`
                : `${activeProjectsCount} / ${totalProjectsCount}`}
            </span>
            <span className="text-[10px] text-indigo-800/80 block mt-0.5">
              Filtre par dates uniquement (sections commune, bilatérale et multilatérale)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
