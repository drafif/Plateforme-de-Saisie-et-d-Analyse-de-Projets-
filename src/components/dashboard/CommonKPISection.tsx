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
  Legend,
  LabelList
} from 'recharts';
import { formatGenericValueAxisTick } from '../../utils/chartAxisFormatters';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';
import { DashboardVisibility, Project } from '../../types';
import {
  hasAnyVisibleBlockInSection,
  hasAnyVisibleKpiInBlock,
  isDashboardKpiVisible
} from '../../dashboard/dashboardVisibilityCatalog';
import { useCommonKPIs } from '../../hooks/useCommonKPIs';
import { formatCurrencyTND, formatCurrencyTNDCompact } from '../../utils/formatCurrencyTND';
import SectionHeader from './SectionHeader';
import DashboardSectionShell from './DashboardSectionShell';
import KPICard from './KPICard';
import MaterialsAnalysisBlock from './MaterialsAnalysisBlock';
import BeneficiariesAnalysisBlock from './BeneficiariesAnalysisBlock';
import { BudgetTooltip, ProjectsCountTooltip } from './ChartTooltips';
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
  const showFinancialBlock = hasAnyVisibleKpiInBlock(visibility, 'common.financial');
  const showTemporalBlock = hasAnyVisibleKpiInBlock(visibility, 'common.temporal');
  const showActivitiesBlock = hasAnyVisibleKpiInBlock(visibility, 'common.activities');
  const showMaterials = hasAnyVisibleKpiInBlock(visibility, 'common.materials');
  const showBeneficiaries = hasAnyVisibleKpiInBlock(visibility, 'common.beneficiaries');
  const anyBlock = hasAnyVisibleBlockInSection(visibility, 'common');

  const showBudgetTotal = isDashboardKpiVisible(visibility, 'common.financial.budgetTotal');
  const showBudgetMoyen = isDashboardKpiVisible(visibility, 'common.financial.budgetMoyen');
  const showBudgetBilateral = isDashboardKpiVisible(visibility, 'common.financial.budgetBilateral');
  const showBudgetMultilateral = isDashboardKpiVisible(visibility, 'common.financial.budgetMultilateral');
  const showChartRepartition = isDashboardKpiVisible(visibility, 'common.financial.chartRepartition');
  const showChartDevises = isDashboardKpiVisible(visibility, 'common.financial.chartDevises');
  const showFinancialCards =
    showBudgetTotal || showBudgetMoyen || showBudgetBilateral || showBudgetMultilateral;
  const showFinancialCharts = showChartRepartition || showChartDevises;

  const showTotalProjets = isDashboardKpiVisible(visibility, 'common.temporal.totalProjets');
  const showRepartitionNombreProjetsParType = isDashboardKpiVisible(
    visibility,
    'common.temporal.repartitionNombreProjetsParType'
  );
  const showChartRepartitionNombreProjets = isDashboardKpiVisible(
    visibility,
    'common.temporal.chartRepartitionNombreProjets'
  );
  const showDureeMoyenne = isDashboardKpiVisible(visibility, 'common.temporal.dureeMoyenne');
  const showEnCours = isDashboardKpiVisible(visibility, 'common.temporal.enCours');
  const showEcheances6Mois = isDashboardKpiVisible(visibility, 'common.temporal.echeances6Mois');

  const showTotalActivites = isDashboardKpiVisible(visibility, 'common.activities.totalActivites');
  const showTauxRealisation = isDashboardKpiVisible(visibility, 'common.activities.tauxRealisation');
  const showMoyenneParProjet = isDashboardKpiVisible(visibility, 'common.activities.moyenneParProjet');

  const bilBudgetShare =
    financial.totalTND > 0 ? Math.round((financial.bilateralTND / financial.totalTND) * 100) : 0;
  const mulBudgetShare =
    financial.totalTND > 0 ? Math.round((financial.multilateralTND / financial.totalTND) * 100) : 0;

  return (
    <DashboardSectionShell variant="common" id="dashboard-common-section">
      <section className="space-y-8">
      <SectionHeader
        title="Projet de partenariat MJS"
        description="Indicateurs transverses (finances, calendrier, activités, matériels et bénéficiaires) sur la période sélectionnée."
        icon={Database}
      />

      {!anyBlock && (
        <p className="text-sm text-slate-500 italic px-1">Aucun indicateur activé pour cette section.</p>
      )}

      {showFinancialBlock && (
      <>
      {showFinancialCards && (
      <div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">KPI financiers</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {showBudgetTotal && (
          <KPICard
            title="Budget total (TND)"
            value={formatCurrencyTNDCompact(financial.totalTND)}
            valueTitle={formatCurrencyTND(financial.totalTND)}
            size="financial"
            icon={Landmark}
            subtitle="Somme des budgets TND déclarés sur la période"
          />
          )}
          {showBudgetMoyen && (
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
          )}
          {showBudgetBilateral && (
          <KPICard
            title="Budget bilatéral"
            value={formatCurrencyTNDCompact(financial.bilateralTND)}
            valueTitle={formatCurrencyTND(financial.bilateralTND)}
            size="financial"
            icon={Building2}
            subtitle={financial.totalTND > 0 ? `${bilBudgetShare} % du total TND` : 'Part du total non calculable'}
            iconClassName="bg-blue-50 text-blue-600"
          />
          )}
          {showBudgetMultilateral && (
          <KPICard
            title="Budget multilatéral"
            value={formatCurrencyTNDCompact(financial.multilateralTND)}
            valueTitle={formatCurrencyTND(financial.multilateralTND)}
            size="financial"
            icon={Building2}
            subtitle={financial.totalTND > 0 ? `${mulBudgetShare} % du total TND` : 'Part du total non calculable'}
            iconClassName="bg-violet-50 text-violet-600"
          />
          )}
        </div>
      </div>
      )}

      {showFinancialCharts && (
      <div className="space-y-6">
        {showChartRepartition && (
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
        )}

        {showChartDevises && (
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
          {financial.currencyChartData.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Aucune devise déclarée.</p>
          ) : (
            <>
              <div className="md:hidden">
                <MobileProgressBarList
                  items={financial.currencyChartData.map((d, i): MobileProgressBarItem => ({
                    name: String(d.name),
                    value: Number(d.value),
                    formattedValue: `${formatGenericValueAxisTick(Number(d.value))} ${d.name}`,
                    color: COLORS_PALETTE[(i + 2) % COLORS_PALETTE.length]
                  }))}
                />
              </div>
              <div className="hidden md:block h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={financial.currencyChartData}
                    layout="vertical"
                    margin={{ left: 10, right: 56, top: 8, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" allowDecimals={false} fontSize={10} stroke="#94a3b8" tickFormatter={formatGenericValueAxisTick} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={48}
                      fontSize={10}
                      stroke="#94a3b8"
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
                      <LabelList dataKey="value" position="right" formatter={formatGenericValueAxisTick} style={{ fontSize: 10, fill: '#475569' }} />
                      {financial.currencyChartData.map((_, index) => (
                        <Cell key={`cur-${index}`} fill={COLORS_PALETTE[(index + 2) % COLORS_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
        )}
      </div>
      )}
      </>
      )}

      {showTemporalBlock && (
      <div className="space-y-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">KPI temporels</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {showTotalProjets && (
          <KPICard
            title="Total projets"
            value={temporal.total}
            icon={Building2}
            subtitle="Projets sur la période sélectionnée"
          />
          )}
          {showRepartitionNombreProjetsParType && (
          <>
          <KPICard
            title="Projets bilatéraux"
            value={temporal.bilateral}
            icon={Building2}
            subtitle={
              temporal.total > 0
                ? `${temporal.bilRatio} % du nombre de projets`
                : 'Aucun projet sur la période'
            }
            iconClassName="bg-blue-50 text-blue-600"
          />
          <KPICard
            title="Projets multilatéraux (PTF)"
            value={temporal.multilateral}
            icon={Building2}
            subtitle={
              temporal.total > 0
                ? `${temporal.mulRatio} % du nombre de projets`
                : 'Aucun projet sur la période'
            }
            iconClassName="bg-violet-50 text-violet-600"
          />
          </>
          )}
          {showDureeMoyenne && (
          <KPICard
            title="Durée moyenne"
            value={`${temporal.averageDurationMonths.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} mois`}
            icon={Calendar}
            subtitle="Durée calendaire moyenne (début → fin) par projet"
            iconClassName="bg-cyan-50 text-cyan-600"
          />
          )}
          {showEnCours && (
          <KPICard
            title="En cours"
            value={temporal.running}
            icon={Calendar}
            subtitle={`${temporal.notStarted} à venir · ${temporal.completed} terminés (statut calendaire)`}
            iconClassName="bg-amber-50 text-amber-600"
          />
          )}
          {showEcheances6Mois && (
          <KPICard
            title="Échéances (6 mois)"
            value={temporal.upcomingEndWithin6Months}
            icon={Calendar}
            subtitle="Projets dont la date de fin est dans les 6 prochains mois"
            iconClassName="bg-rose-50 text-rose-600"
          />
          )}
        </div>

        {showChartRepartitionNombreProjets && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Répartition du nombre de projets par type
              </h4>
              <PieChartIcon className="h-4 w-4 text-blue-500" />
            </div>
            <div className="h-52">
              {temporal.projectCountByTypeChartData.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-16">Aucun projet sur la période.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={temporal.projectCountByTypeChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={64}
                      paddingAngle={3}
                      label={({ value, payload }) => {
                        const pct = (payload as { sharePct?: number } | undefined)?.sharePct ?? 0;
                        return `${value ?? 0} (${pct} %)`;
                      }}
                      labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                    >
                      {temporal.projectCountByTypeChartData.map((_, index) => (
                        <Cell key={`temp-proj-count-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ProjectsCountTooltip />} />
                    <Legend
                      wrapperStyle={{ fontSize: '11px' }}
                      formatter={(value, entry) => {
                        const payload = entry.payload as { value?: number; sharePct?: number } | undefined;
                        const count = payload?.value ?? 0;
                        const pct = payload?.sharePct ?? 0;
                        return `${value} : ${count} (${pct} %)`;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {showActivitiesBlock && (
      <div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">KPI activités</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {showTotalActivites && (
          <KPICard
            title="Total activités"
            value={activities.totalActivities}
            icon={Milestone}
            subtitle="Activités enregistrées sur tous les projets filtrés"
          />
          )}
          {showTauxRealisation && (
          <KPICard
            title="Taux de réalisation"
            value={`${activities.activityRate}%`}
            icon={Milestone}
            subtitle={`${activities.completedActivities} réalisées sur ${activities.totalActivities} activités`}
            iconClassName="bg-emerald-50 text-emerald-600"
          />
          )}
          {showMoyenneParProjet && (
          <KPICard
            title="Moyenne / projet"
            value={activities.averagePerProject}
            icon={Milestone}
            subtitle="Nombre moyen d'activités par projet"
            iconClassName="bg-indigo-50 text-indigo-600"
          />
          )}
        </div>
      </div>
      )}

      {showMaterials && (
        <MaterialsAnalysisBlock
          stats={materialsStats}
          headerAction={materialsPdfAction}
          visibility={visibility}
          materialsBlockId="common.materials"
        />
      )}

      {showBeneficiaries && (
        <BeneficiariesAnalysisBlock
          stats={beneficiariesStats}
          visibility={visibility}
          beneficiariesBlockId="common.beneficiaries"
        />
      )}
      </section>
    </DashboardSectionShell>
  );
}
