/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { ClipboardCheck, MapPinned, Percent } from 'lucide-react';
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
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';
import { DashboardVisibility, Project } from '../../types';
import {
  hasAnyVisibleBlockInSection,
  hasAnyVisibleKpiInBlock,
  isDashboardKpiVisible
} from '../../dashboard/dashboardVisibilityCatalog';
import { useMultilateralKPIs } from '../../hooks/useMultilateralKPIs';
import SectionHeader from './SectionHeader';
import DashboardSectionShell from './DashboardSectionShell';
import SectorCountBarChart from './SectorCountBarChart';
import KPICard from './KPICard';
import MaterialsAnalysisBlock from './MaterialsAnalysisBlock';
import BeneficiariesAnalysisBlock from './BeneficiariesAnalysisBlock';
import { COLORS_PALETTE } from './chartConstants';
import { ProjectsCountTooltip } from './ChartTooltips';
import RankedCountBarChart from './RankedCountBarChart';
import { formatFrenchCount } from '../../utils/frenchLabels';
import { yAxisWidthForCategoryLabels } from '../../utils/chartYAxisLayout';

interface MultilateralKPISectionProps {
  visibility: DashboardVisibility;
  projects: Project[];
  periodStart: string | null;
  periodEnd: string | null;
  materialsPdfAction?: React.ReactNode;
}

export default function MultilateralKPISection({
  visibility,
  projects,
  periodStart,
  periodEnd,
  materialsPdfAction
}: MultilateralKPISectionProps) {
  const { count, localization, governance, programmatic, projectTypeChartData, materialsStats, beneficiariesStats } =
    useMultilateralKPIs(projects, periodStart, periodEnd);

  const governorateYAxisWidth = useMemo(
    () => yAxisWidthForCategoryLabels(localization.governorateData.map((d) => d.name)),
    [localization.governorateData]
  );

  if (count === 0) {
    return (
      <DashboardSectionShell variant="multilateral" id="dashboard-multilateral-section">
        <SectionHeader
          title="Partie PTF"
          description="Aucun projet multilatéral sur la période sélectionnée."
          icon={ClipboardCheck}
          accentClassName="text-violet-600"
        />
      </DashboardSectionShell>
    );
  }

  const nationalLocalData = [
    { name: 'National', value: localization.national },
    { name: 'Local', value: localization.local }
  ].filter((d) => d.value > 0);

  const showSummary = hasAnyVisibleKpiInBlock(visibility, 'multilateral.summary');
  const showLocalization = hasAnyVisibleKpiInBlock(visibility, 'multilateral.localization');
  const showProjectTypes = hasAnyVisibleKpiInBlock(visibility, 'multilateral.projectTypes');
  const showGovernance = hasAnyVisibleKpiInBlock(visibility, 'multilateral.governance');
  const showMaterials = hasAnyVisibleKpiInBlock(visibility, 'multilateral.materials');
  const showBeneficiaries = hasAnyVisibleKpiInBlock(visibility, 'multilateral.beneficiaries');

  const showRealisationMoyenne = isDashboardKpiVisible(visibility, 'multilateral.summary.realisationMoyenne');
  const showCouvertureTerritoriale = isDashboardKpiVisible(
    visibility,
    'multilateral.summary.couvertureTerritoriale'
  );
  const showObjectifsDocumentes = isDashboardKpiVisible(visibility, 'multilateral.summary.objectifsDocumentes');
  const showChartNationalVsLocal = isDashboardKpiVisible(
    visibility,
    'multilateral.localization.chartNationalVsLocal'
  );
  const showChartGouvernorats = isDashboardKpiVisible(visibility, 'multilateral.localization.chartGouvernorats');
  const showChartTypesProjets = isDashboardKpiVisible(visibility, 'multilateral.projectTypes.chartTypesProjets');
  const showChartBailleursFinanciers = isDashboardKpiVisible(
    visibility,
    'multilateral.governance.chartBailleursFinanciers'
  );
  const showChartTranchesRealisation = isDashboardKpiVisible(
    visibility,
    'multilateral.governance.chartTranchesRealisation'
  );
  const anyBlock = hasAnyVisibleBlockInSection(visibility, 'multilateral');

  return (
    <DashboardSectionShell variant="multilateral" id="dashboard-multilateral-section">
    <section className="space-y-6">
      <SectionHeader
        title="Partie PTF"
        description="Projets multilatéraux sur la période : synthèse, localisation, types, gouvernance, matériels et bénéficiaires."
        icon={ClipboardCheck}
        accentClassName="text-violet-600"
      />

      {!anyBlock && (
        <p className="text-sm text-slate-500 italic px-1">Aucun indicateur activé pour cette section.</p>
      )}

      {showSummary && (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {showRealisationMoyenne && (
        <KPICard
          title="Réalisation moyenne"
          value={`${governance.averageCompletion}%`}
          icon={Percent}
          subtitle={`Moyenne des taux saisis sur ${count} projet(s) multilatéral(aux)`}
          iconClassName="bg-violet-50 text-violet-600"
        />
        )}
        {showCouvertureTerritoriale && (
        <KPICard
          title="Couverture territoriale"
          value={formatFrenchCount(
            localization.territorialCoverage.delegations,
            'délégation',
            'délégations'
          )}
          icon={MapPinned}
          subtitle={`${formatFrenchCount(
            localization.territorialCoverage.municipalities,
            'municipalité',
            'municipalités'
          )} distinctes — projets multilatéraux à échelle locale`}
          iconClassName="bg-cyan-50 text-cyan-600"
        />
        )}
        {showObjectifsDocumentes && (
        <KPICard
          title="Objectifs documentés"
          value={`${programmatic.objectivesDocumentedRate}%`}
          icon={ClipboardCheck}
          subtitle={`Projets avec résumé et objectif · ~${programmatic.averageResultsCount} résultats / projet`}
          iconClassName="bg-emerald-50 text-emerald-600"
        />
        )}
      </div>
      )}

      {showLocalization && (
      <div
        className={`grid grid-cols-1 ${
          showChartNationalVsLocal && showChartGouvernorats ? 'lg:grid-cols-2' : ''
        } gap-6`}
      >
        {showChartNationalVsLocal && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-1">
            National vs local ({localization.nationalPct}% / {localization.localPct}%)
          </h4>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={nationalLocalData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={65}>
                  <Cell fill="#8b5cf6" />
                  <Cell fill="#06b6d4" />
                </Pie>
                <Tooltip content={<ProjectsCountTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}

        {showChartGouvernorats && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Gouvernorats (projets locaux)</h4>
          <div className="md:hidden">
            <MobileProgressBarList
              items={localization.governorateData.map((d): MobileProgressBarItem => ({
                name: d.name,
                value: d.value,
                formattedValue: String(d.value),
                color: '#8b5cf6'
              }))}
              emptyMessage="Aucun gouvernorat renseigné."
            />
          </div>
          <div className="hidden md:block h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={localization.governorateData}
                layout="vertical"
                margin={{ left: 4, right: 48, top: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" allowDecimals={false} fontSize={10} />
                <YAxis type="category" dataKey="name" width={governorateYAxisWidth} fontSize={10} tick={{ fill: '#64748b' }} />
                <Tooltip content={<ProjectsCountTooltip />} labelFormatter={(label) => String(label)} />
                <Bar dataKey="value" name="Nombre de projets" fill="#8b5cf6" radius={[0, 4, 4, 0]}>
                  <LabelList dataKey="value" position="right" style={{ fontSize: 10, fill: '#475569' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}
      </div>
      )}

      {showProjectTypes && showChartTypesProjets && (
      <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-200 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Types de projet</h3>
          <p className="text-xs text-slate-500 mt-1">Nombre de projets multilatéraux par type de projet.</p>
        </div>
        <SectorCountBarChart
          data={projectTypeChartData}
          barFill={COLORS_PALETTE[5]}
          emptyMessage="Aucun type renseigné."
        />
      </div>
      )}

      {showGovernance && (
      <div
        className={`grid grid-cols-1 ${
          showChartBailleursFinanciers && showChartTranchesRealisation ? 'lg:grid-cols-2' : ''
        } gap-4`}
      >
        {showChartBailleursFinanciers && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Top bailleurs financiers</h4>
          <RankedCountBarChart
            data={governance.topFinancial}
            barFill="#8b5cf6"
            emptyMessage="Aucun bailleur financier renseigné."
          />
        </div>
        )}
        {showChartTranchesRealisation && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Tranches de réalisation</h4>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={programmatic.completionTrancheData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={8} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis allowDecimals={false} fontSize={10} />
                <Tooltip content={<ProjectsCountTooltip />} labelFormatter={(label) => String(label)} />
                <Bar dataKey="value" name="Nombre de projets" fill="#6366f1">
                  {programmatic.completionTrancheData.map((_, i) => (
                    <Cell key={`tr-${i}`} fill={COLORS_PALETTE[i % COLORS_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}
      </div>
      )}

      {showMaterials && (
        <MaterialsAnalysisBlock
          title="Matériels PTF"
          description="Valeur par projet et par bailleur (partenaire de mise en œuvre) pour les projets multilatéraux uniquement."
          stats={materialsStats}
          visibility={visibility}
          materialsBlockId="multilateral.materials"
          headerAction={materialsPdfAction}
        />
      )}

      {showBeneficiaries && (
        <BeneficiariesAnalysisBlock
          title="Bénéficiaires PTF"
          description="Répartition des bénéficiaires pour les projets multilatéraux uniquement."
          stats={beneficiariesStats}
          visibility={visibility}
          beneficiariesBlockId="multilateral.beneficiaries"
        />
      )}
    </section>
    </DashboardSectionShell>
  );
}
