/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Building2,
  Calendar,
  Database,
  Globe2,
  Landmark,
  Milestone,
  PieChart as PieChartIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts';
import { DashboardVisibility, Project } from '../../types';
import { hasAnyVisibleBlockInSection, isDashboardBlockVisible } from '../../dashboard/dashboardVisibilityCatalog';
import { useCommonKPIs } from '../../hooks/useCommonKPIs';
import { formatCurrencyTND, formatCurrencyTNDCompact } from '../../utils/formatCurrencyTND';
import SectionHeader from './SectionHeader';
import DashboardSectionShell from './DashboardSectionShell';
import KPICard from './KPICard';
import MaterialsAnalysisBlock from './MaterialsAnalysisBlock';
import BeneficiariesAnalysisBlock from './BeneficiariesAnalysisBlock';
import { BudgetTooltip } from './ChartTooltips';
import { COLORS_PALETTE } from './chartConstants';

interface CommonKPISectionProps {
  visibility: DashboardVisibility;
  projects: Project[];
  periodStart: string | null;
  periodEnd: string | null;
  materialsPdfAction?: React.ReactNode;
}

export default function CommonKPISection({
  visibility,
  projects,
  periodStart,
  periodEnd,
  materialsPdfAction
}: CommonKPISectionProps) {
  const { financial, temporal, activities, materialsStats, beneficiariesStats } = useCommonKPIs(
    projects,
    periodStart,
    periodEnd
  );
  const showFinancial = isDashboardBlockVisible(visibility, 'common.financial');
  const showTemporal = isDashboardBlockVisible(visibility, 'common.temporal');
  const showActivities = isDashboardBlockVisible(visibility, 'common.activities');
  const showMaterials = isDashboardBlockVisible(visibility, 'common.materials');
  const showBeneficiaries = isDashboardBlockVisible(visibility, 'common.beneficiaries');
  const anyBlock = hasAnyVisibleBlockInSection(visibility, 'common');

  const bilBudgetShare =
    financial.totalTND > 0 ? Math.round((financial.bilateralTND / financial.totalTND) * 100) : 0;
  const mulBudgetShare =
    financial.totalTND > 0 ? Math.round((financial.multilateralTND / financial.totalTND) * 100) : 0;

  return (
    <DashboardSectionShell variant="common" id="dashboard-common-section">
      <section className="space-y-8">
      <SectionHeader
        title="Partie commune"
        description="Indicateurs transverses (finances, calendrier, activités, matériels et bénéficiaires) sur la période sélectionnée."
        icon={Database}
      />

      {!anyBlock && (
        <p className="text-sm text-slate-500 italic px-1">Aucun indicateur activé pour cette section.</p>
      )}

      {showFinancial && (
      <>
      <div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">KPI financiers</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Budget total (TND)"
            value={formatCurrencyTNDCompact(financial.totalTND)}
            valueTitle={formatCurrencyTND(financial.totalTND)}
            size="financial"
            icon={Landmark}
            subtitle="Somme des budgets TND déclarés sur la période"
          />
          <KPICard
            title="Budget moyen / projet"
            value={formatCurrencyTNDCompact(financial.averageTND)}
            valueTitle={formatCurrencyTND(financial.averageTND)}
            size="financial"
            icon={Landmark}
            subtitle={
              financial.projectsWithBudget > 0
                ? `Moyenne sur ${financial.projectsWithBudget} projet(s) avec budget déclaré`
                : 'Aucun budget déclaré'
            }
            iconClassName="bg-emerald-50 text-emerald-600"
          />
          <KPICard
            title="Budget bilatéral"
            value={formatCurrencyTNDCompact(financial.bilateralTND)}
            valueTitle={formatCurrencyTND(financial.bilateralTND)}
            size="financial"
            icon={Building2}
            subtitle={financial.totalTND > 0 ? `${bilBudgetShare} % du total TND` : 'Part du total non calculable'}
            iconClassName="bg-blue-50 text-blue-600"
          />
          <KPICard
            title="Budget multilatéral"
            value={formatCurrencyTNDCompact(financial.multilateralTND)}
            valueTitle={formatCurrencyTND(financial.multilateralTND)}
            size="financial"
            icon={Building2}
            subtitle={financial.totalTND > 0 ? `${mulBudgetShare} % du total TND` : 'Part du total non calculable'}
            iconClassName="bg-violet-50 text-violet-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Répartition budgétaire par type
            </h4>
            <PieChartIcon className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="h-48">
            {financial.financialChartData.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-16">Aucun budget déclaré.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={financial.financialChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                  >
                    {financial.financialChartData.map((_, index) => (
                      <Cell key={`fin-type-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<BudgetTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Devises étrangères mobilisées
              </h4>
              <p className="text-[10px] text-slate-500 mt-0.5">Montant déclaré par code ISO (projets avec montant &gt; 0)</p>
            </div>
            <Globe2 className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="h-48">
            {financial.currencyChartData.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">Aucune devise déclarée.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={financial.currencyChartData}
                  layout="vertical"
                  margin={{ left: 10, right: 24, top: 8, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" allowDecimals={false} fontSize={10} stroke="#94a3b8" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={72}
                    fontSize={10}
                    stroke="#94a3b8"
                    tickFormatter={(v) => (v.length > 10 ? `${v.substring(0, 8)}…` : v)}
                  />
                  <Tooltip
                    formatter={(value: number, _name, item) => {
                      const currency = String(item?.payload?.name ?? '');
                      return [
                        `${new Intl.NumberFormat('fr-TN').format(Number(value))} ${currency}`,
                        'Montant'
                      ];
                    }}
                    labelFormatter={(label) => String(label)}
                  />
                  <Bar dataKey="value" fill={COLORS_PALETTE[2]} radius={[0, 4, 4, 0]}>
                    {financial.currencyChartData.map((_, index) => (
                      <Cell key={`cur-${index}`} fill={COLORS_PALETTE[(index + 2) % COLORS_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
      </>
      )}

      {showTemporal && (
      <div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">KPI temporels</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total projets"
            value={temporal.total}
            icon={Building2}
            subtitle={`Répartition : ${temporal.bilateral} bilatéraux (${temporal.bilRatio} %) · ${temporal.multilateral} multilatéraux (${temporal.mulRatio} %)`}
          />
          <KPICard
            title="Durée moyenne"
            value={`${temporal.averageDurationMonths.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} mois`}
            icon={Calendar}
            subtitle="Durée calendaire moyenne (début → fin) par projet"
            iconClassName="bg-cyan-50 text-cyan-600"
          />
          <KPICard
            title="En cours"
            value={temporal.running}
            icon={Calendar}
            subtitle={`${temporal.notStarted} à venir · ${temporal.completed} terminés (statut calendaire)`}
            iconClassName="bg-amber-50 text-amber-600"
          />
          <KPICard
            title="Échéances (6 mois)"
            value={temporal.upcomingEndWithin6Months}
            icon={Calendar}
            subtitle="Projets dont la date de fin est dans les 6 prochains mois"
            iconClassName="bg-rose-50 text-rose-600"
          />
        </div>
      </div>
      )}

      {showActivities && (
      <div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">KPI activités</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KPICard
            title="Total activités"
            value={activities.totalActivities}
            icon={Milestone}
            subtitle="Activités enregistrées sur tous les projets filtrés"
          />
          <KPICard
            title="Taux de réalisation"
            value={`${activities.activityRate}%`}
            icon={Milestone}
            subtitle={`${activities.completedActivities} réalisées sur ${activities.totalActivities} activités`}
            iconClassName="bg-emerald-50 text-emerald-600"
          />
          <KPICard
            title="Moyenne / projet"
            value={activities.averagePerProject}
            icon={Milestone}
            subtitle="Nombre moyen d'activités par projet"
            iconClassName="bg-indigo-50 text-indigo-600"
          />
        </div>
      </div>
      )}

      {showMaterials && (
        <MaterialsAnalysisBlock stats={materialsStats} headerAction={materialsPdfAction} />
      )}

      {showBeneficiaries && <BeneficiariesAnalysisBlock stats={beneficiariesStats} />}
      </section>
    </DashboardSectionShell>
  );
}
