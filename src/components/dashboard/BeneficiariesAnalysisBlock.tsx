/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Building2, ListCollapse, Users } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';
import { PREDEFINED_BENEFICIARIES, CUSTOM_BENEFICIARIES_CHART_KEY } from '../../data';
import { BeneficiariesStats } from '../../hooks/dashboard/computeBeneficiariesStats';
import { isDashboardKpiVisible } from '../../dashboard/dashboardVisibilityCatalog';
import type { DashboardKpiId, DashboardVisibility } from '../../types';
import { yAxisWidthForCategoryLabels } from '../../utils/chartYAxisLayout';
import { COLORS_PALETTE } from './chartConstants';
import KPICard from './KPICard';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';

type BeneficiariesKpiBlockId =
  | 'common.beneficiaries'
  | 'bilateral.beneficiaries'
  | 'multilateral.beneficiaries';

interface BeneficiariesAnalysisBlockProps {
  title?: string;
  description?: string;
  stats: BeneficiariesStats;
  compact?: boolean;
  visibility?: DashboardVisibility;
  beneficiariesBlockId?: BeneficiariesKpiBlockId;
}

function beneficiariesKpiId(blockId: BeneficiariesKpiBlockId, key: string): DashboardKpiId {
  return `${blockId}.${key}` as DashboardKpiId;
}

export default function BeneficiariesAnalysisBlock({
  title = 'Répartition des Bénéficiaires par Projet',
  description = 'Effectifs par projet et par catégorie, filtrés selon la période.',
  stats,
  compact = false,
  visibility,
  beneficiariesBlockId = 'common.beneficiaries'
}: BeneficiariesAnalysisBlockProps) {
  const showKpi = (key: string) =>
    !visibility || isDashboardKpiVisible(visibility, beneficiariesKpiId(beneficiariesBlockId, key));

  const projectData = compact ? stats.projectChartData.slice(0, 8) : stats.projectChartData;
  const projectYAxisWidth = useMemo(
    () => yAxisWidthForCategoryLabels(projectData.map((d) => d.name)),
    [projectData]
  );
  const projectMobileItems: MobileProgressBarItem[] = useMemo(
    () => projectData.map((d) => {
      const total = Number(d.total) || 0;
      return { name: String(d.name), value: total, formattedValue: total.toLocaleString('fr-TN'), color: COLORS_PALETTE[0] };
    }),
    [projectData]
  );
  const avgPerProject =
    stats.projectsWithBeneficiaries > 0
      ? Math.round(stats.totalCount / stats.projectsWithBeneficiaries)
      : 0;

  return (
    <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-200 shadow-sm space-y-5">
      <div className="space-y-1 border-b border-slate-100 pb-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 font-display">
          <Users className="h-5 w-5 text-emerald-600" />
          <span>{title}</span>
        </h3>
        <p className="text-xs text-slate-500">{description}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {showKpi('totalBeneficiaires') && (
        <KPICard
          title="Total bénéficiaires"
          value={stats.totalCount.toLocaleString('fr-TN')}
          icon={Users}
          subtitle="Sur la période sélectionnée"
          iconClassName="bg-emerald-50 text-emerald-600"
        />
        )}
        {showKpi('typesDistincts') && (
        <KPICard
          title="Types distincts"
          value={stats.typeDistribution.length}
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
          subtitle={`Impact moyen ~ ${avgPerProject} / projet`}
          iconClassName="bg-amber-50 text-amber-600"
        />
        )}
      </div>

      {(showKpi('chartParProjet') || showKpi('chartParType')) && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {showKpi('chartParProjet') && (
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Bénéficiaires par Projet
          </h4>
          {projectData.length === 0 ? (
            <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
              <span className="text-xs text-slate-400">Aucun bénéficiaire déclaré.</span>
            </div>
          ) : (
            <>
              <div className="md:hidden">
                <MobileProgressBarList items={projectMobileItems} />
              </div>
              <div className={`hidden md:block ${compact ? 'h-56' : 'h-72'}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={projectData}
                    layout="vertical"
                    margin={{ left: 4, right: 30, top: 10, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke="#94a3b8"
                      fontSize={10}
                      width={projectYAxisWidth}
                      tick={{ fill: '#64748b' }}
                    />
                    <Tooltip />
                    {!compact && <Legend wrapperStyle={{ fontSize: '10px' }} />}
                    {PREDEFINED_BENEFICIARIES.map((beneficiary, index) => (
                      <Bar
                        key={beneficiary}
                        dataKey={beneficiary}
                        stackId="beneficiaries"
                        fill={COLORS_PALETTE[index % COLORS_PALETTE.length]}
                      />
                    ))}
                    <Bar
                      dataKey={CUSTOM_BENEFICIARIES_CHART_KEY}
                      stackId="beneficiaries"
                      fill="#64748b"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
        )}

        {showKpi('chartParType') && (
        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Répartition globale par type
          </h4>
          <div className={compact ? 'h-56' : 'h-72'}>
            {stats.typeDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
                <span className="text-xs text-slate-400">Aucune catégorie.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.typeDistribution}
                  margin={{ left: 10, right: 20, top: 10, bottom: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={9}
                    angle={-25}
                    textAnchor="end"
                    height={70}
                  />
                  <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]}>
                    {stats.typeDistribution.map((_, index) => (
                      <Cell key={`benef-type-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        )}
      </div>
      )}
    </div>
  );
}
