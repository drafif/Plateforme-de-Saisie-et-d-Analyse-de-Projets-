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
  Tooltip,
  Cell,
  LabelList
} from 'recharts';
import { BeneficiariesStats } from '../../hooks/dashboard/computeBeneficiariesStats';
import { isDashboardKpiVisible } from '../../dashboard/dashboardVisibilityCatalog';
import type { DashboardKpiId, DashboardVisibility } from '../../types';
import { COLORS_PALETTE } from './chartConstants';
import KPICard from './KPICard';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';
import { BarColumnTooltip } from './ChartTooltips';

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
            <MobileProgressBarList items={projectMobileItems} />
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
                  margin={{ top: 24, right: 8, left: 8, bottom: 4 }}
                >
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    fontSize={12}
                    fontWeight={500}
                    fill="#475569"
                    tick={{ fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                    height={70}
                  />
                  <Tooltip content={<BarColumnTooltip label="Bénéficiaires" />} cursor={{ fill: 'rgba(241, 245, 249, 0.5)', radius: 12 }} />
                  <Bar dataKey="value" maxBarSize={28} background={{ fill: '#f1f5f9', radius: 999 }} radius={[999, 999, 999, 999]}>
                    {stats.typeDistribution.map((_, index) => (
                      <Cell key={`benef-type-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                    ))}
                    <LabelList dataKey="value" position="top" style={{ fontSize: 11, fontWeight: 600, fill: '#475569' }} />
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
