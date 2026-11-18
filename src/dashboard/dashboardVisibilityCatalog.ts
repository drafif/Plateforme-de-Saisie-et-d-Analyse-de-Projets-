/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  DashboardBlockId,
  DashboardKpiId,
  DashboardSectionId,
  DashboardVisibility
} from '../types';

export const DASHBOARD_SECTION_IDS: DashboardSectionId[] = [
  'common',
  'bilateral',
  'multilateral'
];

export const DASHBOARD_BLOCK_IDS: DashboardBlockId[] = [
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
  'multilateral.beneficiaries'
];

const LEGACY_COMMON_SECTORS_BLOCK = 'common.sectors';
const LEGACY_FINANCIAL_CHART_REP_COUNT = 'common.financial.chartRepartitionNombreProjets';

type MaterialsBlockId = 'common.materials' | 'bilateral.materials' | 'multilateral.materials';
type BeneficiariesBlockId =
  | 'common.beneficiaries'
  | 'bilateral.beneficiaries'
  | 'multilateral.beneficiaries';

export interface DashboardKpiCatalogEntry {
  id: DashboardKpiId;
  label: string;
  description?: string;
}

export interface DashboardBlockCatalogEntry {
  id: DashboardBlockId;
  label: string;
  description?: string;
  kpis: DashboardKpiCatalogEntry[];
}

export interface DashboardSectionCatalogEntry {
  id: DashboardSectionId;
  title: string;
  description: string;
  blocks: DashboardBlockCatalogEntry[];
}

function materialsKpis(blockId: MaterialsBlockId): DashboardKpiCatalogEntry[] {
  return [
    { id: `${blockId}.valeurTotale`, label: 'Valeur totale matériels' },
    { id: `${blockId}.nombreEquipements`, label: "Nombre d'équipements" },
    { id: `${blockId}.projetsDotes`, label: 'Projets dotés' },
    { id: `${blockId}.chartParProjet`, label: 'Graphique — valeur par projet' },
    { id: `${blockId}.chartParBailleur`, label: 'Graphique — valeur par bailleur / source' },
    { id: `${blockId}.chartParBeneficiaire`, label: 'Graphique — répartition par bénéficiaire de matériel' }
  ] as DashboardKpiCatalogEntry[];
}

function beneficiariesKpis(blockId: BeneficiariesBlockId): DashboardKpiCatalogEntry[] {
  return [
    { id: `${blockId}.totalBeneficiaires`, label: 'Total bénéficiaires' },
    { id: `${blockId}.typesDistincts`, label: 'Types distincts' },
    { id: `${blockId}.projetsConcernes`, label: 'Projets concernés' },
    { id: `${blockId}.chartParProjet`, label: 'Graphique — bénéficiaires par projet' },
    { id: `${blockId}.chartParType`, label: 'Graphique — répartition par type' }
  ] as DashboardKpiCatalogEntry[];
}

/** Libellés alignés sur le tableau de bord principal (ordre d’affichage identique). */
export const DASHBOARD_VISIBILITY_CATALOG: DashboardSectionCatalogEntry[] = [
  {
    id: 'common',
    title: 'Projet de partenariat MJS',
    description:
      'Indicateurs transverses (finances, calendrier, activités, matériels et bénéficiaires) sur la période sélectionnée.',
    blocks: [
      {
        id: 'common.financial',
        label: 'KPI financiers',
        description:
          'Budget total et moyen (TND), répartition bilatéral / multilatéral, graphique devises étrangères.',
        kpis: [
          { id: 'common.financial.budgetTotal', label: 'Budget total (TND)' },
          { id: 'common.financial.budgetMoyen', label: 'Budget moyen / projet' },
          { id: 'common.financial.budgetBilateral', label: 'Budget bilatéral' },
          { id: 'common.financial.budgetMultilateral', label: 'Budget multilatéral' },
          { id: 'common.financial.chartRepartition', label: 'Graphique — répartition budgétaire par type' },
          { id: 'common.financial.chartDevises', label: 'Graphique — devises étrangères mobilisées' }
        ]
      },
      {
        id: 'common.temporal',
        label: 'KPI temporels',
        description:
          'Total projets, répartition bilatéral / PTF (chiffres et graphique), durée moyenne, statuts calendaires et échéances à 6 mois.',
        kpis: [
          { id: 'common.temporal.totalProjets', label: 'Total projets' },
          {
            id: 'common.temporal.repartitionNombreProjetsParType',
            label: 'Répartition du nombre de projets par type (chiffres et %)'
          },
          {
            id: 'common.temporal.chartRepartitionNombreProjets',
            label: 'Graphique — répartition du nombre de projets par type'
          },
          { id: 'common.temporal.dureeMoyenne', label: 'Durée moyenne' },
          { id: 'common.temporal.enCours', label: 'En cours' },
          { id: 'common.temporal.echeances6Mois', label: 'Échéances (6 mois)' }
        ]
      },
      {
        id: 'common.activities',
        label: 'KPI activités',
        description: 'Volume d’activités, taux de réalisation et moyenne par projet.',
        kpis: [
          { id: 'common.activities.totalActivites', label: 'Total activités' },
          { id: 'common.activities.tauxRealisation', label: 'Taux de réalisation' },
          { id: 'common.activities.moyenneParProjet', label: 'Moyenne / projet' }
        ]
      },
      {
        id: 'common.materials',
        label: 'Suivi & analyse des matériels reçus',
        description:
          'Valeur totale matériels, graphiques par projet et par bailleur ; bouton rapport PDF matériels.',
        kpis: materialsKpis('common.materials')
      },
      {
        id: 'common.beneficiaries',
        label: 'Répartition des bénéficiaires par projet',
        description: 'Effectifs, types distincts, graphiques par projet et par catégorie.',
        kpis: beneficiariesKpis('common.beneficiaries')
      }
    ]
  },
  {
    id: 'bilateral',
    title: 'Partie bilatérale',
    description:
      'Projets bilatéraux sur la période : synthèse, géographie, domaines, partenariats, matériels et bénéficiaires.',
    blocks: [
      {
        id: 'bilateral.summary',
        label: 'Synthèse bilatérale',
        description:
          'Diversité géographique (pays partenaires) et combinaisons uniques partenaire tunisien / étranger.',
        kpis: [
          { id: 'bilateral.summary.diversiteGeographique', label: 'Diversité géographique' },
          { id: 'bilateral.summary.partenairesCombines', label: 'Combinaisons partenaires' }
        ]
      },
      {
        id: 'bilateral.geography',
        label: 'Géographie',
        description: 'Distribution par continent et top 10 pays partenaires.',
        kpis: [
          { id: 'bilateral.geography.chartContinents', label: 'Distribution par continent' },
          { id: 'bilateral.geography.chartTopPays', label: 'Top 10 pays partenaires' }
        ]
      },
      {
        id: 'bilateral.domains',
        label: "Domaines d'intervention",
        description:
          'Graphique horizontal : projets bilatéraux par domaine (multi-domaines comptés dans chaque domaine).',
        kpis: [{ id: 'bilateral.domains.chartDomaines', label: "Graphique — projets par domaine" }]
      },
      {
        id: 'bilateral.partnership',
        label: 'Partenariats',
        description: 'Top partenaires étrangers et top partenaires tunisiens.',
        kpis: [
          { id: 'bilateral.partnership.chartPartenairesEtrangers', label: 'Top partenaires étrangers' },
          { id: 'bilateral.partnership.chartPartenairesTunisiens', label: 'Top partenaires tunisiens' }
        ]
      },
      {
        id: 'bilateral.materials',
        label: 'Matériels — bilatéraux',
        description: 'Valeur par projet et par bailleur (pays), projets bilatéraux uniquement.',
        kpis: materialsKpis('bilateral.materials')
      },
      {
        id: 'bilateral.beneficiaries',
        label: 'Bénéficiaires — bilatéraux',
        description: 'Répartition des bénéficiaires pour les projets bilatéraux uniquement.',
        kpis: beneficiariesKpis('bilateral.beneficiaries')
      }
    ]
  },
  {
    id: 'multilateral',
    title: 'Partie PTF',
    description:
      'Projets multilatéraux sur la période : synthèse, localisation, types, gouvernance, matériels et bénéficiaires.',
    blocks: [
      {
        id: 'multilateral.summary',
        label: 'Synthèse multilatérale',
        description:
          'Réalisation moyenne, couverture territoriale (délégations / municipalités, projets locaux) et objectifs documentés.',
        kpis: [
          { id: 'multilateral.summary.realisationMoyenne', label: 'Réalisation moyenne' },
          { id: 'multilateral.summary.couvertureTerritoriale', label: 'Couverture territoriale' },
          { id: 'multilateral.summary.objectifsDocumentes', label: 'Objectifs documentés' }
        ]
      },
      {
        id: 'multilateral.localization',
        label: 'Localisation',
        description: 'Répartition national vs local et graphique des gouvernorats (projets locaux).',
        kpis: [
          { id: 'multilateral.localization.chartNationalVsLocal', label: 'National vs local' },
          { id: 'multilateral.localization.chartGouvernorats', label: 'Gouvernorats (projets locaux)' }
        ]
      },
      {
        id: 'multilateral.projectTypes',
        label: 'Types de projet',
        description: 'Graphique : nombre de projets multilatéraux par type de projet.',
        kpis: [
          { id: 'multilateral.projectTypes.chartTypesProjets', label: 'Graphique — types de projet' }
        ]
      },
      {
        id: 'multilateral.governance',
        label: 'Gouvernance & programmation',
        description: 'Top bailleurs financiers et tranches de taux de réalisation.',
        kpis: [
          { id: 'multilateral.governance.chartBailleursFinanciers', label: 'Top bailleurs financiers' },
          { id: 'multilateral.governance.chartTranchesRealisation', label: 'Tranches de réalisation' }
        ]
      },
      {
        id: 'multilateral.materials',
        label: 'Matériels PTF',
        description:
          'Valeur par projet et par bailleur (partenaire de mise en œuvre), projets multilatéraux uniquement.',
        kpis: materialsKpis('multilateral.materials')
      },
      {
        id: 'multilateral.beneficiaries',
        label: 'Bénéficiaires PTF',
        description: 'Répartition des bénéficiaires pour les projets multilatéraux uniquement.',
        kpis: beneficiariesKpis('multilateral.beneficiaries')
      }
    ]
  }
];

export const DASHBOARD_KPI_IDS: DashboardKpiId[] = DASHBOARD_VISIBILITY_CATALOG.flatMap((section) =>
  section.blocks.flatMap((block) => block.kpis.map((k) => k.id))
);

function sectionFromBlockId(blockId: DashboardBlockId): DashboardSectionId {
  return blockId.split('.')[0] as DashboardSectionId;
}

export function blockIdFromKpiId(kpiId: DashboardKpiId): DashboardBlockId {
  const idx = kpiId.lastIndexOf('.');
  return kpiId.slice(0, idx) as DashboardBlockId;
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

export const DEFAULT_DASHBOARD_VISIBILITY = buildDefaultDashboardVisibility();

export function mergeDashboardVisibility(
  partial?: Partial<DashboardVisibility> | null
): DashboardVisibility {
  const base = buildDefaultDashboardVisibility();
  if (!partial) return base;

  if (partial.sections) {
    for (const sectionId of DASHBOARD_SECTION_IDS) {
      if (typeof partial.sections[sectionId] === 'boolean') {
        base.sections[sectionId] = partial.sections[sectionId]!;
      }
    }
  }

  const rawBlocks = (partial.blocks ?? {}) as Record<string, boolean | undefined>;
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

export function isDashboardSectionVisible(
  visibility: DashboardVisibility,
  sectionId: DashboardSectionId
): boolean {
  return visibility.sections[sectionId] !== false;
}

export function isDashboardBlockVisible(
  visibility: DashboardVisibility,
  blockId: DashboardBlockId
): boolean {
  const sectionId = sectionFromBlockId(blockId);
  if (!isDashboardSectionVisible(visibility, sectionId)) return false;
  return visibility.blocks[blockId] !== false;
}

export function isDashboardKpiVisible(
  visibility: DashboardVisibility,
  kpiId: DashboardKpiId
): boolean {
  const blockId = blockIdFromKpiId(kpiId);
  if (!isDashboardBlockVisible(visibility, blockId)) return false;
  return visibility.kpis[kpiId] !== false;
}

export function kpiIdsForBlock(blockId: DashboardBlockId): DashboardKpiId[] {
  return DASHBOARD_KPI_IDS.filter((id) => blockIdFromKpiId(id) === blockId);
}

export function hasAnyVisibleKpiInBlock(
  visibility: DashboardVisibility,
  blockId: DashboardBlockId
): boolean {
  if (!isDashboardBlockVisible(visibility, blockId)) return false;
  return kpiIdsForBlock(blockId).some((kpiId) => visibility.kpis[kpiId] !== false);
}

export function hasAnyVisibleBlockInSection(
  visibility: DashboardVisibility,
  sectionId: DashboardSectionId
): boolean {
  if (!isDashboardSectionVisible(visibility, sectionId)) return false;
  return blockIdsForSection(sectionId).some((blockId) => hasAnyVisibleKpiInBlock(visibility, blockId));
}

export function atLeastOneDashboardSectionVisible(visibility: DashboardVisibility): boolean {
  return DASHBOARD_SECTION_IDS.some((id) => isDashboardSectionVisible(visibility, id));
}

export function blockIdsForSection(sectionId: DashboardSectionId): DashboardBlockId[] {
  return DASHBOARD_BLOCK_IDS.filter((id) => sectionFromBlockId(id) === sectionId);
}

export function countVisibleKpisInBlock(
  visibility: DashboardVisibility,
  blockId: DashboardBlockId
): { visible: number; total: number } {
  const ids = kpiIdsForBlock(blockId);
  const visible = ids.filter((id) => isDashboardKpiVisible(visibility, id)).length;
  return { visible, total: ids.length };
}
