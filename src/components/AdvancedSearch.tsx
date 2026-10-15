/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Project, ProjectBilateral, ProjectMultilateral } from '../types';
import { getActivityBeneficiaries } from '../data';
import { getProjectDisplayCode } from '../projectDisplayCode';
import { Search, Eye, Percent, Calendar, Landmark } from 'lucide-react';
import { motion } from 'motion/react';

export interface SearchParams {
  text: string;
  minBudget: string;
  maxBudget: string;
  periodStart: string;
  periodEnd: string;
  minCompletion: string;
}

export interface SearchHighlight {
  field: string;
  snippet: string;
}

export interface SearchMatchResult {
  project: Project;
  highlights: SearchHighlight[];
}

interface AdvancedSearchProps {
  projects: Project[];
  onOpenProject: (project: Project) => void;
}

export function getProjectCompletionRate(project: Project): number {
  if (project.type === 'multilateral') {
    return (project as ProjectMultilateral).completionPercentage || 0;
  }
  const total = project.activities.length;
  if (total === 0) return 0;
  const completed = project.activities.filter((a) => a.status === 'réalisée').length;
  return Math.round((completed / total) * 100);
}

function projectIntersectsPeriod(project: Project, periodStart: string, periodEnd: string): boolean {
  if (!periodStart && !periodEnd) return true;
  if (periodStart && project.endDate && project.endDate < periodStart) return false;
  if (periodEnd && project.startDate && project.startDate > periodEnd) return false;
  return true;
}

function makeSnippet(text: string, term: string, maxLen = 120): string {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(term.toLowerCase());
  if (idx === -1) return text.slice(0, maxLen);
  const start = Math.max(0, idx - 30);
  const end = Math.min(text.length, idx + term.length + 50);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < text.length ? '...' : '';
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

function collectSearchableEntries(project: Project): Array<{ field: string; value: string }> {
  const entries: Array<{ field: string; value: string }> = [];
  entries.push({ field: 'Code projet', value: getProjectDisplayCode(project) });

  if (project.type === 'bilateral') {
    const p = project as ProjectBilateral;
    entries.push(
      { field: 'Nom', value: p.name || '' },
      { field: 'Acronyme', value: p.acronym || '' },
      { field: 'Description', value: p.description || '' },
      { field: 'Type de projet', value: p.projectType || '' },
      { field: 'Partenaire tunisien', value: p.tunisianPartner || '' },
      { field: 'Partenaire étranger', value: p.foreignPartner || '' },
      { field: 'Continent', value: p.continent || '' },
      { field: 'Pays', value: p.country || '' },
      { field: 'Domaines', value: (p.domains || []).join(', ') }
    );
  } else {
    const p = project as ProjectMultilateral;
    entries.push(
      { field: 'Nom', value: p.name || '' },
      { field: 'Acronyme', value: p.acronym || '' },
      { field: 'Programme', value: p.programName || '' },
      { field: 'Type de projet', value: p.projectType || '' },
      { field: 'Partenaire de mise en œuvre', value: p.implementationPartner || '' },
      { field: 'Partenaire financier', value: p.financialPartner || '' },
      { field: 'Chef de projet', value: p.projectManager || '' },
      { field: 'Contact', value: p.contactName || '' },
      { field: 'Département', value: p.responsibleDepartment || '' },
      { field: 'Résumé', value: p.summary || '' },
      { field: 'Objectif', value: p.objective || '' },
      { field: 'Résultats attendus', value: (p.results || []).join(' | ') },
      { field: 'Groupes cibles', value: (p.targetGroups || []).join(', ') }
    );
  }

  project.activities.forEach((act) => {
    entries.push({ field: `Activité #${act.index} — Libellé`, value: act.label || '' });
    entries.push({ field: `Activité #${act.index} — Résultat`, value: act.result || '' });
    getActivityBeneficiaries(act).forEach((b) => {
      entries.push({
        field: `Activité #${act.index} — Bénéficiaire`,
        value: `${b.label} (${b.count})`
      });
    });
  });

  (project.materials || []).forEach((mat) => {
    entries.push({ field: 'Matériel — Référence', value: mat.reference || '' });
    entries.push({ field: 'Matériel — Libellé', value: mat.label || '' });
  });

  return entries.filter((e) => e.value.trim());
}

export function hasActiveSearchFilters(params: SearchParams): boolean {
  return !!(
    params.text.trim() ||
    params.minBudget ||
    params.maxBudget ||
    params.periodStart ||
    params.periodEnd ||
    params.minCompletion
  );
}

export function matchProject(project: Project, params: SearchParams): SearchMatchResult | null {
  const term = params.text.trim().toLowerCase();
  const highlights: SearchHighlight[] = [];

  if (term) {
    let textMatched = false;
    for (const entry of collectSearchableEntries(project)) {
      if (entry.value.toLowerCase().includes(term)) {
        textMatched = true;
        highlights.push({
          field: entry.field,
          snippet: makeSnippet(entry.value, term)
        });
      }
    }
    if (!textMatched) return null;
  }

  const budget = project.budgetTND || 0;
  if (params.minBudget && budget < parseFloat(params.minBudget)) return null;
  if (params.maxBudget && budget > parseFloat(params.maxBudget)) return null;

  if (!projectIntersectsPeriod(project, params.periodStart, params.periodEnd)) return null;

  if (params.minCompletion) {
    const minVal = parseFloat(params.minCompletion);
    if (!Number.isNaN(minVal) && getProjectCompletionRate(project) < minVal) return null;
  }

  return { project, highlights };
}

export function highlightText(text: string, term: string): React.ReactNode {
  if (!term.trim()) return text;

  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-amber-200 text-amber-900 rounded px-0.5 font-semibold">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

const DEFAULT_PARAMS: SearchParams = {
  text: '',
  minBudget: '',
  maxBudget: '',
  periodStart: '',
  periodEnd: '',
  minCompletion: ''
};

export default function AdvancedSearch({ projects, onOpenProject }: AdvancedSearchProps) {
  const [params, setParams] = useState<SearchParams>(DEFAULT_PARAMS);

  const results = useMemo(() => {
    if (!hasActiveSearchFilters(params)) {
      return projects.map((project) => ({ project, highlights: [] as SearchHighlight[] }));
    }
    return projects
      .map((p) => matchProject(p, params))
      .filter((r): r is SearchMatchResult => r !== null);
  }, [projects, params]);

  const updateParam = <K extends keyof SearchParams>(key: K, value: SearchParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const formatBudget = (amount?: number) =>
    new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(amount || 0);

  return (
    <div className="space-y-6" id="advanced-search-page">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-2">
        <h2 className="text-xl font-bold font-display text-slate-900 flex items-center gap-2">
          <Search className="h-5 w-5 text-indigo-600" />
          Recherche Avancée
        </h2>
        <p className="text-xs text-slate-500">
          Filtrez dynamiquement les projets, activités, bénéficiaires et matériels. Tous les projets sont affichés par défaut.
        </p>
      </div>

      <div
        className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5"
        id="advanced-search-form"
      >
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
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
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
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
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
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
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
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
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

      <div className="space-y-4" id="advanced-search-results">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-700">
            {results.length} projet{results.length !== 1 ? 's' : ''} affiché{results.length !== 1 ? 's' : ''}
          </p>
        </div>

        {results.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-dashed border-slate-200 text-center space-y-2">
            <Search className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500">Aucun projet ne correspond à vos critères.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {results.map(({ project, highlights }) => {
              const title =
                project.type === 'bilateral'
                  ? (project as ProjectBilateral).acronym || project.name
                  : project.name;
              const completion = getProjectCompletionRate(project);
              const term = params.text.trim();

                return (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-indigo-200 transition-colors space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900 font-display">
                            {term ? highlightText(title, term) : title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              project.type === 'bilateral'
                                ? 'bg-blue-50 text-blue-700 border border-blue-100'
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                            }`}
                          >
                            {project.type === 'bilateral' ? 'Bilatéral' : 'Multilatéral'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                            {completion}% réalisé
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatBudget(project.budgetTND)} • {project.startDate || '?'} → {project.endDate || '?'}
                        </p>
                      </div>
                      <button
                        type="button"
                        id={`btn-open-project-${project.id}`}
                        onClick={() => onOpenProject(project)}
                        className="shrink-0 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                        Voir la fiche
                      </button>
                    </div>

                    {highlights.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                          Correspondances trouvées
                        </p>
                        <div className="space-y-1.5">
                          {highlights.slice(0, 6).map((h, idx) => (
                            <div
                              key={`${project.id}-hl-${idx}`}
                              className="text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2"
                            >
                              <span className="font-semibold text-indigo-700">{h.field} : </span>
                              <span className="text-slate-700">
                                {term ? highlightText(h.snippet, term) : h.snippet}
                              </span>
                            </div>
                          ))}
                          {highlights.length > 6 && (
                            <p className="text-[10px] text-slate-400 italic">
                              + {highlights.length - 6} autre(s) correspondance(s)
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
