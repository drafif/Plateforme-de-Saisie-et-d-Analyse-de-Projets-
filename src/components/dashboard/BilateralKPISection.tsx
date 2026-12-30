/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Globe2, Handshake, MapPin } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { DashboardVisibility, Project } from '../../types';
import {
  hasAnyVisibleBlockInSection,
  hasAnyVisibleKpiInBlock,
  isDashboardKpiVisible
} from '../../dashboard/dashboardVisibilityCatalog';
import { useBilateralKPIs } from '../../hooks/useBilateralKPIs';
import SectionHeader from './SectionHeader';
import DashboardSectionShell from './DashboardSectionShell';
import SectorCountBarChart from './SectorCountBarChart';
import KPICard from './KPICard';
import MaterialsAnalysisBlock from './MaterialsAnalysisBlock';
import BeneficiariesAnalysisBlock from './BeneficiariesAnalysisBlock';
import { COLORS_PALETTE } from './chartConstants';
import { ProjectsCountTooltip } from './ChartTooltips';
import RankedCountBarChart from './RankedCountBarChart';

interface BilateralKPISectionProps {
  visibility: DashboardVisibility;
  projects: Project[];
  periodStart: string | null;
  periodEnd: string | null;
  materialsPdfAction?: React.ReactNode;
  beneficiariesPdfAction?: React.ReactNode;
}

export default function BilateralKPISection({
  visibility,
  projects,
  periodStart,
  periodEnd,
  materialsPdfAction,
  beneficiariesPdfAction
}: BilateralKPISectionProps) {
  const { count, geographic, partnership, domainChartData, materialsStats, beneficiariesStats } =
    useBilateralKPIs(projects, periodStart, periodEnd);

  if (count === 0) {
    return (
      <DashboardSectionShell variant="bilateral" id="dashboard-bilateral-section">
        <SectionHeader
          title="Partie bilatérale"
          description="Aucun projet bilatéral sur la période sélectionnée."
          icon={Globe2}
          accentClassName="text-blue-600"
        />
      </DashboardSectionShell>
    );
  }

  const showSummary = hasAnyVisibleKpiInBlock(visibility, 'bilateral.summary');
  const showGeography = hasAnyVisibleKpiInBlock(visibility, 'bilateral.geography');
  const showDomains = hasAnyVisibleKpiInBlock(visibility, 'bilateral.domains');
  const showPartnership = hasAnyVisibleKpiInBlock(visibility, 'bilateral.partnership');
  const showMaterials = hasAnyVisibleKpiInBlock(visibility, 'bilateral.materials');
  const showBeneficiaries = hasAnyVisibleKpiInBlock(visibility, 'bilateral.beneficiaries');

  const showDiversiteGeographique = isDashboardKpiVisible(
    visibility,
    'bilateral.summary.diversiteGeographique'
  );
  const showPartenairesCombines = isDashboardKpiVisible(visibility, 'bilateral.summary.partenairesCombines');
  const showChartContinents = isDashboardKpiVisible(visibility, 'bilateral.geography.chartContinents');
  const showChartTopPays = isDashboardKpiVisible(visibility, 'bilateral.geography.chartTopPays');
  const showChartDomaines = isDashboardKpiVisible(visibility, 'bilateral.domains.chartDomaines');
  const showChartPartenairesEtrangers = isDashboardKpiVisible(
    visibility,
    'bilateral.partnership.chartPartenairesEtrangers'
  );
  const showChartPartenairesTunisiens = isDashboardKpiVisible(
    visibility,
    'bilateral.partnership.chartPartenairesTunisiens'
  );
  const anyBlock = hasAnyVisibleBlockInSection(visibility, 'bilateral');

  return (
    <DashboardSectionShell variant="bilateral" id="dashboard-bilateral-section">
    <section className="space-y-6">
      <SectionHeader
        title="Partie bilatérale"
        description="Projets bilatéraux sur la période : synthèse, géographie, domaines, partenariats, matériels et bénéficiaires."
        icon={Globe2}
        accentClassName="text-blue-600"
      />

      {!anyBlock && (
        <p className="text-sm text-slate-500 italic px-1">Aucun indicateur activé pour cette section.</p>
      )}

      {showSummary && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {showDiversiteGeographique && (
        <KPICard
          title="Diversité géographique"
          value={`${geographic.uniqueCountries} pays`}
          icon={MapPin}
          subtitle="Nombre de pays partenaires distincts (hors « Non spécifié »)"
          iconClassName="bg-blue-50 text-blue-600"
        />
        )}
        {showPartenairesCombines && (
        <KPICard
          title="Combinaisons partenaires"
          value={partnership.uniquePartnershipPairs}
          icon={Handshake}
          subtitle="Paires uniques partenaire tunisien / partenaire étranger"
          iconClassName="bg-indigo-50 text-indigo-600"
        />
        )}
      </div>
      )}

      {showGeography && (
      <div className={`grid grid-cols-1 ${showChartContinents && showChartTopPays ? 'lg:grid-cols-2' : ''} gap-6`}>
        {showChartContinents && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-3">Distribution par continent</h4>
          <div className="min-h-[220px] h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={geographic.continentData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={64}
                  label={({ value, payload, name }) => {
                    const row = payload as { name?: string; sharePct?: number } | undefined;
                    const continentName = row?.name ?? (typeof name === 'string' ? name : '') ?? '';
                    const pct = row?.sharePct ?? 0;
                    return `${continentName} : ${value ?? 0} (${pct} %)`;
                  }}
                  labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                >
                  {geographic.continentData.map((_, i) => (
                    <Cell key={`bil-cont-${i}`} fill={COLORS_PALETTE[i % COLORS_PALETTE.length]} />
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
          </div>
        </div>
        )}

        {showChartTopPays && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-3">Top 10 pays partenaires</h4>
          <RankedCountBarChart
            data={geographic.topCountries}
            emptyMessage="Aucun pays renseigné."
            usePalette
          />
        </div>
        )}
      </div>
      )}

      {showDomains && showChartDomaines && (
      <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-200 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Domaines d&apos;intervention</h3>
          <p className="text-xs text-slate-500 mt-1">
            Nombre de projets bilatéraux par domaine (un projet multi-domaines compte dans chaque domaine).
          </p>
        </div>
        <SectorCountBarChart
          data={domainChartData}
          barFill={COLORS_PALETTE[6]}
          emptyMessage="Aucun domaine renseigné."
        />
      </div>
      )}

      {showPartnership && (
      <div
        className={`grid grid-cols-1 ${
          showChartPartenairesEtrangers && showChartPartenairesTunisiens ? 'md:grid-cols-2' : ''
        } gap-4`}
      >
        {showChartPartenairesEtrangers && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Top partenaires étrangers</h4>
          <RankedCountBarChart
            data={partnership.topForeign}
            barFill="#3b82f6"
            emptyMessage="Aucun partenaire étranger renseigné."
          />
        </div>
        )}
        {showChartPartenairesTunisiens && (
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Top partenaires tunisiens</h4>
          <RankedCountBarChart
            data={partnership.topTunisian}
            barFill="#6366f1"
            emptyMessage="Aucun partenaire tunisien renseigné."
          />
        </div>
        )}
      </div>
      )}

      {showMaterials && (
        <MaterialsAnalysisBlock
          title="Matériels — bilatéraux"
          description="Valeur par projet et par bailleur (pays) pour les projets bilatéraux uniquement."
          stats={materialsStats}
          visibility={visibility}
          materialsBlockId="bilateral.materials"
          headerAction={materialsPdfAction}
        />
      )}

      {showBeneficiaries && (
        <BeneficiariesAnalysisBlock
          title="Bénéficiaires d'activités — bilatéraux"
          description="Répartition des bénéficiaires d'activités pour les projets bilatéraux uniquement."
          stats={beneficiariesStats}
          headerAction={beneficiariesPdfAction}
          visibility={visibility}
          beneficiariesBlockId="bilateral.beneficiaries"
        />
      )}
    </section>
    </DashboardSectionShell>
  );
}
