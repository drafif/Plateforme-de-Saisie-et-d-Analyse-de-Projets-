/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Building2, Database, Package, Sparkles } from 'lucide-react';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';
import { MaterialsStats } from '../../hooks/dashboard/computeMaterialsStats';
import { formatCurrencyTND, formatCurrencyTNDCompact } from '../../utils/formatCurrencyTND';
import { isDashboardKpiVisible } from '../../dashboard/dashboardVisibilityCatalog';
import type { DashboardKpiId, DashboardVisibility } from '../../types';
import { COLORS_PALETTE } from './chartConstants';
import KPICard from './KPICard';

type MaterialsKpiBlockId = 'common.materials' | 'bilateral.materials' | 'multilateral.materials';

interface MaterialsAnalysisBlockProps {
  title?: string;
  description?: string;
  stats: MaterialsStats;
  headerAction?: React.ReactNode;
  compact?: boolean;
  visibility?: DashboardVisibility;
  materialsBlockId?: MaterialsKpiBlockId;
}

function materialsKpiId(blockId: MaterialsKpiBlockId, key: string): DashboardKpiId {
  return `${blockId}.${key}` as DashboardKpiId;
}

export default function MaterialsAnalysisBlock({
  title = 'Suivi & Analyse des Matériels Reçus',
  description = 'Valeur des matériels par projet et par bailleur / source.',
  stats,
  headerAction,
  compact = false,
  visibility,
  materialsBlockId = 'common.materials'
}: MaterialsAnalysisBlockProps) {
  const showKpi = (key: string) =>
    !visibility || isDashboardKpiVisible(visibility, materialsKpiId(materialsBlockId, key));

  const projectChartData = compact ? stats.projectData.slice(0, 10) : stats.projectData;
  const donorChartData = compact ? stats.donorData.slice(0, 10) : stats.donorData;
  const beneficiaryChartData = compact ? (stats.beneficiaryData ?? []).slice(0, 10) : (stats.beneficiaryData ?? []);
  const projectsWithMaterial = stats.projectData.length;
  const totalProjectsHint =
    projectsWithMaterial > 0
      ? `${projectsWithMaterial} projet${projectsWithMaterial > 1 ? 's' : ''} avec matériel`
      : undefined;

  const projectMobileItems: MobileProgressBarItem[] = useMemo(
    () => projectChartData.map((d, i) => ({
      name: d.name,
      value: d.value,
      formattedValue: formatCurrencyTNDCompact(d.value),
      color: COLORS_PALETTE[i % COLORS_PALETTE.length]
    })),
    [projectChartData]
  );
  const donorMobileItems: MobileProgressBarItem[] = useMemo(
    () => donorChartData.map((d, i) => ({
      name: d.name,
      value: d.value,
      formattedValue: formatCurrencyTNDCompact(d.value),
      color: COLORS_PALETTE[(i + 3) % COLORS_PALETTE.length]
    })),
    [donorChartData]
  );
  const beneficiaryMobileItems: MobileProgressBarItem[] = useMemo(
    () => beneficiaryChartData.map((d, i) => ({
      name: d.name,
      value: d.value,
      formattedValue: formatCurrencyTNDCompact(d.value),
      color: COLORS_PALETTE[(i + 5) % COLORS_PALETTE.length]
    })),
    [beneficiaryChartData]
  );

  return (
    <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-200 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 font-display">
            <span className="inline-flex items-center justify-center rounded-md p-1 bg-amber-50"><Package className="h-5 w-5 text-amber-600" /></span>
            <span>{title}</span>
          </h3>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        {headerAction}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {showKpi('valeurTotale') && (
        <KPICard
          title="Valeur totale matériels"
          value={formatCurrencyTNDCompact(stats.totalValue)}
          valueTitle={formatCurrencyTND(stats.totalValue)}
          size="financial"
          icon={Sparkles}
          subtitle="Cumul des quantités × prix unitaire (TND)"
          iconClassName="bg-indigo-50 text-indigo-600"
        />
        )}
        {showKpi('nombreEquipements') && (
        <KPICard
          title="Nombre d'équipements"
          value={`${stats.totalQuantity} unités`}
          icon={Database}
          subtitle="Quantités enregistrées"
          iconClassName="bg-emerald-50 text-emerald-600"
        />
        )}
        {showKpi('projetsDotes') && (
        <KPICard
          title="Projets dotés"
          value={`${projectsWithMaterial}`}
          icon={Building2}
          subtitle={totalProjectsHint}
          iconClassName="bg-amber-50 text-amber-600"
        />
        )}
      </div>

      {(showKpi('chartParProjet') || showKpi('chartParBailleur')) && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {showKpi('chartParProjet') && (
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Valeur des Matériels par Projet
          </h4>
          {projectChartData.length === 0 ? (
            <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
              <span className="text-xs text-slate-400">Aucun matériel déclaré.</span>
            </div>
          ) : (
            <MobileProgressBarList items={projectMobileItems} />
          )}
        </div>
        )}

        {showKpi('chartParBailleur') && (
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Valeur des Matériels par Bailleur / Source
          </h4>
          {donorChartData.length === 0 ? (
            <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
              <span className="text-xs text-slate-400">Aucun bailleur renseigné.</span>
            </div>
          ) : (
            <MobileProgressBarList items={donorMobileItems} />
          )}
        </div>
        )}
      </div>
      )}

      {showKpi('chartParBeneficiaire') && beneficiaryChartData.length > 0 && (
      <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Répartition par bénéficiaires de matériels
        </h4>
        <MobileProgressBarList items={beneficiaryMobileItems} />
      </div>
      )}
    </div>
  );
}
