/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Search, Percent, Calendar, Landmark } from 'lucide-react';
import type { SearchParams } from './AdvancedSearch';

interface AdvancedSearchFiltersProps {
  params: SearchParams;
  onChange: (params: SearchParams) => void;
  showTextField?: boolean;
  compact?: boolean;
}

export default function AdvancedSearchFilters({
  params,
  onChange,
  showTextField = true,
  compact = false
}: AdvancedSearchFiltersProps) {
  const updateParam = <K extends keyof SearchParams>(key: K, value: SearchParams[K]) => {
    onChange({ ...params, [key]: value });
  };

  const inputClass = compact
    ? 'w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400 shadow-sm'
    : 'w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400';

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'} id="advanced-search-form">
      {showTextField && (
        <div className="space-y-2">
          <label htmlFor="search-text" className="text-xs font-semibold text-slate-600 uppercase tracking-tight">
            Texte libre
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="search-text"
              type="text"
              value={params.text}
              onChange={(e) => updateParam('text', e.target.value)}
              placeholder="Nom, acronyme, partenaire, activité, matériel, bénéficiaire..."
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3.5 py-2.5 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-1">
          <label htmlFor="search-min-budget" className="text-[11px] font-semibold text-slate-600 uppercase flex items-center gap-1">
            <Landmark className="h-3 w-3" /> Budget min (TND)
          </label>
          <input
            id="search-min-budget"
            type="number"
            min={0}
            value={params.minBudget}
            onChange={(e) => updateParam('minBudget', e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="search-max-budget" className="text-[11px] font-semibold text-slate-600 uppercase flex items-center gap-1">
            <Landmark className="h-3 w-3" /> Budget max (TND)
          </label>
          <input
            id="search-max-budget"
            type="number"
            min={0}
            value={params.maxBudget}
            onChange={(e) => updateParam('maxBudget', e.target.value)}
            placeholder="Illimité"
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="search-period-start" className="text-[11px] font-semibold text-slate-600 uppercase flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Période — début
          </label>
          <input
            id="search-period-start"
            type="date"
            value={params.periodStart}
            onChange={(e) => updateParam('periodStart', e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="search-period-end" className="text-[11px] font-semibold text-slate-600 uppercase flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Période — fin
          </label>
          <input
            id="search-period-end"
            type="date"
            value={params.periodEnd}
            onChange={(e) => updateParam('periodEnd', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="search-min-completion" className="text-[11px] font-semibold text-slate-600 uppercase flex items-center gap-1">
          <Percent className="h-3 w-3" /> Taux de réalisation minimum (%)
        </label>
        <div className="flex items-center gap-4">
          <input
            id="search-min-completion"
            type="range"
            min={0}
            max={100}
            step={5}
            value={params.minCompletion || '0'}
            onChange={(e) => updateParam('minCompletion', e.target.value === '0' ? '' : e.target.value)}
            className="flex-1 accent-indigo-600"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={params.minCompletion}
            onChange={(e) => updateParam('minCompletion', e.target.value)}
            placeholder="0"
            className="w-20 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none"
          />
          <span className="text-xs text-slate-500 shrink-0">%</span>
        </div>
      </div>
    </div>
  );
}
