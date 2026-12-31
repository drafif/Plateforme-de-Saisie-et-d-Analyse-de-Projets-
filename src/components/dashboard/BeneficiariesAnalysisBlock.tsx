/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Building2, ListCollapse, Target, Users } from 'lucide-react';
import { BeneficiariesStats } from '../../hooks/dashboard/computeBeneficiariesStats';
import { isDashboardKpiVisible } from '../../dashboard/dashboardVisibilityCatalog';
import type { DashboardKpiId, DashboardVisibility } from '../../types';
import { formatHeadcount } from '../../utils/activityBeneficiaries';
import { COLORS_PALETTE } from './chartConstants';
import KPICard from './KPICard';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';
import VerticalPillBarChart from '../charts/VerticalPillBarChart';

type BeneficiariesKpiBlockId =
  | 'common.beneficiaries'
  | 'bilateral.beneficiaries'
  | 'multilateral.beneficiaries';

interface BeneficiariesAnalysisBlockProps {
  title?: string;
  description?: string;
  stats: BeneficiariesStats;
  headerAction?: React.ReactNode;
  compact?: boolean;
  visibility?: DashboardVisibility;
  beneficiariesBlockId?: BeneficiariesKpiBlockId;
}

function beneficiariesKpiId(blockId: BeneficiariesKpiBlockId, key: string): DashboardKpiId {
  return `${blockId}.${key}` as DashboardKpiId;
}

export default function BeneficiariesAnalysisBlock({
  title = "Répartition des bénéficiaires d'activités par projet",
  description = 'Effectifs réels et prévus des activités réalisées, selon la période.',
  stats,
  headerAction,
  compact = false,
  visibility,
  beneficiariesBlockId = 'common.beneficiaries'
}: BeneficiariesAnalysisBlockProps) {
  const showKpi = (key: string) =>
    !visibility || isDashboardKpiVisible(visibility, beneficiariesKpiId(beneficiariesBlockId, key));

  const projectData = compact ? stats.projectChartData.slice(0, 8) : stats.projectChartData;
  const projectMobileItems: MobileProgressBarItem[] = useMemo(
    () => projectData.map(({ name, value }) => ({
      name,
      value,
      formattedValue: formatHeadcount(value),
      color: COLORS_PALETTE[0]
    })),
    [projectData]
  );
  const { totals, categories } = stats;
  // Types présents dans au moins une activité réalisée
  const doneCategories = useMemo(
    () => categories.filter((c) => c.actual > 0 || c.planned !== null),
    [categories]
  );
  const typeChartData = useMemo(
    () => categories.filter((c) => c.actual > 0).map((c) => ({ name: c.label, value: c.actual })),
    [categories]
  );

  return (
    <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-200 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 font-display">
            <span className="inline-flex items-center justify-center rounded-md p-1 bg-indigo-50"><Users className="h-5 w-5 text-indigo-600" /></span>
            <span>{title}</span>
          </h3>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        {headerAction}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {showKpi('totalBeneficiaires') && (
        <>
          <KPICard
            title="Bénéficiaires réels"
            value={formatHeadcount(totals.actual)}
            icon={Users}
            subtitle="Activités réalisées"
          />
          <KPICard
            title="Prévus"
            value={formatHeadcount(totals.planned)}
            icon={Target}
            subtitle={totals.actualWithoutPlan > 0
              ? `Activités réalisées, hors ${formatHeadcount(totals.actualWithoutPlan)} réels sans prévu connu`
              : 'Mêmes activités réalisées'}
          />
        </>
        )}
        {showKpi('typesDistincts') && (
        <KPICard
          title="Types distincts"
          value={categories.length}
          icon={ListCollapse}
          subtitle="Catégories touchées"
          iconClassName="bg-indigo-50 text-indigo-600"
        />
        )}
        {showKpi('projetsConcernes') && (
        <KPICard
          title="Projets concernés"
          value={stats.projectsWithBeneficiaries}
          icon={Building2}
          subtitle="Avec au moins un bénéficiaire"
          iconClassName="bg-amber-50 text-amber-600"
        />
        )}
      </div>

      {(showKpi('chartParProjet') || showKpi('chartParType')) && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {showKpi('chartParProjet') && (
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Bénéficiaires réels par projet
          </h4>
          {projectData.length === 0 ? (
            <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
              <span className="text-xs text-slate-400">Aucun bénéficiaire réel sur la période.</span>
            </div>
          ) : (
            <MobileProgressBarList items={projectMobileItems} />
          )}
        </div>
        )}

        {showKpi('chartParType') && (
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Bénéficiaires réels par type / profil
          </h4>
          <VerticalPillBarChart
            data={typeChartData}
            tooltipLabel="Bénéficiaires réels"
            height={compact ? 224 : 288}
            emptyMessage="Aucun bénéficiaire réel sur la période."
          />
        </div>
        )}
      </div>
      )}

      {showKpi('chartParType') && doneCategories.length > 0 && (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-left">
                <th className="px-3 py-2 font-semibold">Type de bénéficiaire</th>
                <th className="px-3 py-2 font-semibold text-right">Prévu</th>
                <th className="px-3 py-2 font-semibold text-right">Réel</th>
              </tr>
            </thead>
            <tbody>
              {doneCategories.map((c) => (
                <tr key={c.label} className="border-t border-slate-100 text-slate-700">
                  <td className="px-3 py-2 font-medium">{c.label}</td>
                  <td className="px-3 py-2 text-right">{formatHeadcount(c.planned)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{formatHeadcount(c.actual)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
