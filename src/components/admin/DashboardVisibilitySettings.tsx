/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { LayoutDashboard, Save } from 'lucide-react';
import type {
  AdminSettings,
  DashboardBlockId,
  DashboardKpiId,
  DashboardSectionId,
  DashboardVisibility,
} from '../../types';
import {
  DASHBOARD_VISIBILITY_CATALOG,
  atLeastOneDashboardSectionVisible,
  blockIdsForSection,
  countVisibleKpisInBlock,
  kpiIdsForBlock,
  mergeDashboardVisibility,
} from '../../dashboard/dashboardVisibilityCatalog';

interface DashboardVisibilitySettingsProps {
  settings: AdminSettings;
  onUpdateSettings: (newSettings: AdminSettings, options?: { silent?: boolean }) => void | Promise<void>;
  onNavigateToDashboard?: () => void;
}

export default function DashboardVisibilitySettings({
  settings,
  onUpdateSettings,
  onNavigateToDashboard,
}: DashboardVisibilitySettingsProps) {
  const [draft, setDraft] = useState<DashboardVisibility>(() =>
    mergeDashboardVisibility(settings.dashboardVisibility)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(mergeDashboardVisibility(settings.dashboardVisibility));
  }, [settings.dashboardVisibility]);

  const setSectionVisible = (sectionId: DashboardSectionId, visible: boolean) => {
    setDraft((prev) => ({
      ...prev,
      sections: { ...prev.sections, [sectionId]: visible },
    }));
  };

  const setBlockVisible = (blockId: DashboardBlockId, visible: boolean) => {
    setDraft((prev) => ({
      ...prev,
      blocks: { ...prev.blocks, [blockId]: visible },
    }));
  };

  const setAllBlocksInSection = (sectionId: DashboardSectionId, visible: boolean) => {
    const ids = blockIdsForSection(sectionId);
    setDraft((prev) => {
      const blocks = { ...prev.blocks };
      const kpis = { ...prev.kpis };
      for (const id of ids) {
        blocks[id] = visible;
        for (const kpiId of kpiIdsForBlock(id)) {
          kpis[kpiId] = visible;
        }
      }
      return { ...prev, blocks, kpis };
    });
  };

  const setKpiVisible = (kpiId: DashboardKpiId, visible: boolean) => {
    setDraft((prev) => ({
      ...prev,
      kpis: { ...prev.kpis, [kpiId]: visible },
    }));
  };

  const setAllKpisInBlock = (blockId: DashboardBlockId, visible: boolean) => {
    const ids = kpiIdsForBlock(blockId);
    setDraft((prev) => {
      const kpis = { ...prev.kpis };
      for (const id of ids) {
        kpis[id] = visible;
      }
      return { ...prev, kpis };
    });
  };

  const handleSave = async () => {
    if (!atLeastOneDashboardSectionVisible(draft)) {
      alert('Au moins une section du tableau de bord doit rester visible.');
      return;
    }
    setSaving(true);
    try {
      await onUpdateSettings({
        ...settings,
        dashboardVisibility: draft,
      });
      onNavigateToDashboard?.();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6"
      id="admin-dashboard-visibility-card"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <h3 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5 text-indigo-600" />
            <span>Visibilité du tableau de bord</span>
          </h3>
          <p className="text-xs text-slate-500 max-w-2xl">
            Les libellés ci-dessous reprennent les <strong>mêmes titres et blocs</strong> que le tableau de bord
            principal (Projet de partenariat MJS, bilatérale, Partie PTF). Un élément masqué est invisible pour{' '}
            <strong>tous les utilisateurs</strong>, y compris les administrateurs. La période KPI (barre sticky) filtre
            les indicateurs ; le type Bilatéral / Multilatéral ne concerne que la liste des projets sous le tableau.
          </p>
        </div>
        <button
          type="button"
          id="btn-save-dashboard-visibility"
          disabled={saving}
          onClick={() => void handleSave()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Enregistrement…' : 'Enregistrer la visibilité'}</span>
        </button>
      </div>

      <div className="space-y-8">
        {DASHBOARD_VISIBILITY_CATALOG.map((section) => {
          const sectionOn = draft.sections[section.id] !== false;
          return (
            <div
              key={section.id}
              className={`space-y-4 rounded-2xl border p-4 ${
                section.id === 'common'
                  ? 'bg-slate-50/80 border-slate-200'
                  : section.id === 'bilateral'
                    ? 'bg-blue-50/40 border-blue-100'
                    : 'bg-violet-50/40 border-violet-100'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{section.title}</h4>
                  <p className="text-xs text-slate-500">{section.description}</p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sectionOn}
                    onChange={(e) => setSectionVisible(section.id, e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Afficher la section
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!sectionOn}
                  onClick={() => setAllBlocksInSection(section.id, true)}
                  className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  Tout afficher (blocs)
                </button>
                <button
                  type="button"
                  disabled={!sectionOn}
                  onClick={() => setAllBlocksInSection(section.id, false)}
                  className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  Tout masquer (blocs)
                </button>
              </div>

              <ul className={`space-y-4 ${!sectionOn ? 'opacity-50 pointer-events-none' : ''}`}>
                {section.blocks.map((block) => {
                  const blockOn = draft.blocks[block.id] !== false;
                  const kpiCounts = countVisibleKpisInBlock(draft, block.id);
                  return (
                    <li
                      key={block.id}
                      className="rounded-xl border border-slate-200/80 bg-white/70 p-3 space-y-2"
                    >
                      <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={blockOn}
                          onChange={(e) => setBlockVisible(block.id, e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="flex-1">
                          <span className="font-semibold block">{block.label}</span>
                          {block.description ? (
                            <span className="text-slate-500 block mt-0.5 leading-snug">{block.description}</span>
                          ) : null}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0 tabular-nums">
                          {kpiCounts.visible}/{kpiCounts.total} KPI
                        </span>
                      </label>

                      <div className="flex flex-wrap gap-2 pl-6">
                        <button
                          type="button"
                          disabled={!blockOn}
                          onClick={() => setAllKpisInBlock(block.id, true)}
                          className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                        >
                          Tout afficher (KPI)
                        </button>
                        <button
                          type="button"
                          disabled={!blockOn}
                          onClick={() => setAllKpisInBlock(block.id, false)}
                          className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                        >
                          Tout masquer (KPI)
                        </button>
                      </div>

                      <ul
                        className={`grid grid-cols-1 md:grid-cols-2 gap-1 pl-6 ${
                          !blockOn ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        {block.kpis.map((kpi) => (
                          <li key={kpi.id}>
                            <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer p-1.5 rounded-md hover:bg-slate-50">
                              <input
                                type="checkbox"
                                checked={draft.kpis[kpi.id] !== false}
                                onChange={(e) => setKpiVisible(kpi.id, e.target.checked)}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <span>
                                <span className="font-medium block">{kpi.label}</span>
                                {kpi.description ? (
                                  <span className="text-slate-400 block mt-0.5 leading-snug">{kpi.description}</span>
                                ) : null}
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
