export const DASHBOARD_SECTION_IDS = ['common', 'bilateral', 'multilateral'] as const;

export const DASHBOARD_BLOCK_IDS = [
  'common.financial',
  'common.temporal',
  'common.activities',
  'common.materials',
  'common.beneficiaries',
  'bilateral.summary',
  'bilateral.geography',
  'bilateral.domains',
  'bilateral.partnership',
  'bilateral.materials',
  'bilateral.beneficiaries',
  'multilateral.summary',
  'multilateral.localization',
  'multilateral.projectTypes',
  'multilateral.governance',
  'multilateral.materials',
  'multilateral.beneficiaries',
] as const;

export const DASHBOARD_KPI_IDS = [
  'common.financial.budgetTotal',
  'common.financial.budgetMoyen',
  'common.financial.budgetBilateral',
  'common.financial.budgetMultilateral',
  'common.financial.chartRepartition',
  'common.financial.chartDevises',
  'common.temporal.totalProjets',
  'common.temporal.repartitionNombreProjetsParType',
  'common.temporal.chartRepartitionNombreProjets',
  'common.temporal.dureeMoyenne',
  'common.temporal.enCours',
  'common.temporal.echeances6Mois',
  'common.activities.totalActivites',
  'common.activities.tauxRealisation',
  'common.activities.moyenneParProjet',
  'common.materials.valeurTotale',
  'common.materials.nombreEquipements',
  'common.materials.projetsDotes',
  'common.materials.chartParProjet',
  'common.materials.chartParBailleur',
  'common.materials.chartParBeneficiaire',
  'common.beneficiaries.totalBeneficiaires',
  'common.beneficiaries.typesDistincts',
  'common.beneficiaries.projetsConcernes',
  'common.beneficiaries.chartParProjet',
  'common.beneficiaries.chartParType',
  'bilateral.summary.diversiteGeographique',
  'bilateral.summary.partenairesCombines',
  'bilateral.geography.chartContinents',
  'bilateral.geography.chartTopPays',
  'bilateral.domains.chartDomaines',
  'bilateral.partnership.chartPartenairesEtrangers',
  'bilateral.partnership.chartPartenairesTunisiens',
  'bilateral.materials.valeurTotale',
  'bilateral.materials.nombreEquipements',
  'bilateral.materials.projetsDotes',
  'bilateral.materials.chartParProjet',
  'bilateral.materials.chartParBailleur',
  'bilateral.materials.chartParBeneficiaire',
  'bilateral.beneficiaries.totalBeneficiaires',
  'bilateral.beneficiaries.typesDistincts',
  'bilateral.beneficiaries.projetsConcernes',
  'bilateral.beneficiaries.chartParProjet',
  'bilateral.beneficiaries.chartParType',
  'multilateral.summary.realisationMoyenne',
  'multilateral.summary.couvertureTerritoriale',
  'multilateral.summary.objectifsDocumentes',
  'multilateral.localization.chartNationalVsLocal',
  'multilateral.localization.chartGouvernorats',
  'multilateral.projectTypes.chartTypesProjets',
  'multilateral.governance.chartBailleursFinanciers',
  'multilateral.governance.chartTranchesRealisation',
  'multilateral.materials.valeurTotale',
  'multilateral.materials.nombreEquipements',
  'multilateral.materials.projetsDotes',
  'multilateral.materials.chartParProjet',
  'multilateral.materials.chartParBailleur',
  'multilateral.materials.chartParBeneficiaire',
  'multilateral.beneficiaries.totalBeneficiaires',
  'multilateral.beneficiaries.typesDistincts',
  'multilateral.beneficiaries.projetsConcernes',
  'multilateral.beneficiaries.chartParProjet',
  'multilateral.beneficiaries.chartParType',
] as const;

const LEGACY_COMMON_SECTORS_BLOCK = 'common.sectors';
const LEGACY_FINANCIAL_CHART_REP_COUNT = 'common.financial.chartRepartitionNombreProjets';

export type DashboardSectionId = (typeof DASHBOARD_SECTION_IDS)[number];
export type DashboardBlockId = (typeof DASHBOARD_BLOCK_IDS)[number];
export type DashboardKpiId = (typeof DASHBOARD_KPI_IDS)[number];

export interface DashboardVisibility {
  sections: Record<DashboardSectionId, boolean>;
  blocks: Record<DashboardBlockId, boolean>;
  kpis: Record<DashboardKpiId, boolean>;
}

function applyLegacyChartRepartitionNombreProjetsMigration(
  base: DashboardVisibility,
  rawKpis: Record<string, boolean | undefined>
): void {
  const legacy = rawKpis[LEGACY_FINANCIAL_CHART_REP_COUNT];
  if (typeof legacy !== 'boolean') return;
  if (rawKpis['common.temporal.chartRepartitionNombreProjets'] === undefined) {
    base.kpis['common.temporal.chartRepartitionNombreProjets'] = legacy;
  }
}

function applyLegacySectorsBlockMigration(
  base: DashboardVisibility,
  rawBlocks: Record<string, boolean | undefined>
): void {
  const legacy = rawBlocks[LEGACY_COMMON_SECTORS_BLOCK];
  if (typeof legacy !== 'boolean') return;
  if (rawBlocks['bilateral.domains'] === undefined) {
    base.blocks['bilateral.domains'] = legacy;
  }
  if (rawBlocks['multilateral.projectTypes'] === undefined) {
    base.blocks['multilateral.projectTypes'] = legacy;
  }
}

export function buildDefaultDashboardVisibility(): DashboardVisibility {
  const sections = Object.fromEntries(
    DASHBOARD_SECTION_IDS.map((id) => [id, true])
  ) as Record<DashboardSectionId, boolean>;

  const blocks = Object.fromEntries(
    DASHBOARD_BLOCK_IDS.map((id) => [id, true])
  ) as Record<DashboardBlockId, boolean>;

  const kpis = Object.fromEntries(
    DASHBOARD_KPI_IDS.map((id) => [id, true])
  ) as Record<DashboardKpiId, boolean>;

  return { sections, blocks, kpis };
}

export function mergeDashboardVisibility(raw: unknown): DashboardVisibility {
  const base = buildDefaultDashboardVisibility();
  if (!raw || typeof raw !== 'object') return base;

  const partial = raw as {
    sections?: Partial<Record<DashboardSectionId, boolean>>;
    blocks?: Partial<Record<DashboardBlockId, boolean>> & Record<string, boolean | undefined>;
    kpis?: Partial<Record<DashboardKpiId, boolean>>;
  };

  if (partial.sections) {
    for (const sectionId of DASHBOARD_SECTION_IDS) {
      if (typeof partial.sections[sectionId] === 'boolean') {
        base.sections[sectionId] = partial.sections[sectionId]!;
      }
    }
  }

  const rawBlocks = partial.blocks ?? {};
  const rawKpis = (partial.kpis ?? {}) as Record<string, boolean | undefined>;
  applyLegacySectorsBlockMigration(base, rawBlocks);
  applyLegacyChartRepartitionNombreProjetsMigration(base, rawKpis);

  if (partial.blocks) {
    for (const blockId of DASHBOARD_BLOCK_IDS) {
      if (typeof partial.blocks[blockId] === 'boolean') {
        base.blocks[blockId] = partial.blocks[blockId]!;
      }
    }
  }

  if (partial.kpis) {
    for (const kpiId of DASHBOARD_KPI_IDS) {
      if (typeof partial.kpis[kpiId] === 'boolean') {
        base.kpis[kpiId] = partial.kpis[kpiId]!;
      }
    }
  }

  return base;
}

export function atLeastOneDashboardSectionVisible(visibility: DashboardVisibility): boolean {
  return DASHBOARD_SECTION_IDS.some((id) => visibility.sections[id] !== false);
}
