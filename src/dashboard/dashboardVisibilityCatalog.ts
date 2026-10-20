/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { DashboardBlockId, DashboardSectionId, DashboardVisibility } from '../types';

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

export interface DashboardBlockCatalogEntry {
  id: DashboardBlockId;
  label: string;
  description?: string;
}

export interface DashboardSectionCatalogEntry {
  id: DashboardSectionId;
  title: string;
  description: string;
  blocks: DashboardBlockCatalogEntry[];
}

/** Libellés alignés sur le tableau de bord principal (ordre d’affichage identique). */
export const DASHBOARD_VISIBILITY_CATALOG: DashboardSectionCatalogEntry[] = [
  {
    id: 'common',
    title: 'Partie commune',
    description:
      'Indicateurs transverses (finances, calendrier, activités, matériels et bénéficiaires) sur la période sélectionnée.',
    blocks: [
      {
        id: 'common.financial',
        label: 'KPI financiers',
        description:
          'Budget total et moyen (TND), répartition bilatéral / multilatéral, graphique devises étrangères.'
      },
      {
        id: 'common.temporal',
        label: 'KPI temporels',
        description: 'Total projets, durée moyenne, statuts calendaires et échéances à 6 mois.'
      },
      {
        id: 'common.activities',
        label: 'KPI activités',
        description: 'Volume d’activités, taux de réalisation et moyenne par projet.'
      },
      {
        id: 'common.materials',
        label: 'Suivi & analyse des matériels reçus',
        description:
          'Valeur totale matériels, graphiques par projet et par bailleur ; bouton rapport PDF matériels.'
      },
      {
        id: 'common.beneficiaries',
        label: 'Répartition des bénéficiaires par projet',
        description: 'Effectifs, types distincts, graphiques par projet et par catégorie.'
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
          'Diversité géographique (pays partenaires) et combinaisons uniques partenaire tunisien / étranger.'
      },
      {
        id: 'bilateral.geography',
        label: 'Géographie',
        description: 'Distribution par continent et top 10 pays partenaires.'
      },
      {
        id: 'bilateral.domains',
        label: "Domaines d'intervention",
        description: 'Graphique horizontal : projets bilatéraux par domaine (multi-domaines comptés dans chaque domaine).'
      },
      {
        id: 'bilateral.partnership',
        label: 'Partenariats',
        description: 'Top partenaires étrangers et top partenaires tunisiens.'
      },
      {
        id: 'bilateral.materials',
        label: 'Matériels — bilatéraux',
        description: 'Valeur par projet et par bailleur (pays), projets bilatéraux uniquement.'
      },
      {
        id: 'bilateral.beneficiaries',
        label: 'Bénéficiaires — bilatéraux',
        description: 'Répartition des bénéficiaires pour les projets bilatéraux uniquement.'
      }
    ]
  },
  {
    id: 'multilateral',
    title: 'Partie multilatérale',
    description:
      'Projets multilatéraux sur la période : synthèse, localisation, types, gouvernance, matériels et bénéficiaires.',
    blocks: [
      {
        id: 'multilateral.summary',
        label: 'Synthèse multilatérale',
        description:
          'Réalisation moyenne, couverture territoriale (délégations / municipalités, projets locaux) et objectifs documentés.'
      },
      {
        id: 'multilateral.localization',
        label: 'Localisation',
        description: 'Répartition national vs local et graphique des gouvernorats (projets locaux).'
      },
      {
        id: 'multilateral.projectTypes',
        label: 'Types de projet',
        description: 'Graphique : nombre de projets multilatéraux par type de projet.'
      },
      {
        id: 'multilateral.governance',
        label: 'Gouvernance & programmation',
        description: 'Top bailleurs financiers et tranches de taux de réalisation.'
      },
      {
        id: 'multilateral.materials',
        label: 'Matériels — multilatéraux',
        description: 'Valeur par projet et par bailleur (partenaire de mise en œuvre), projets multilatéraux uniquement.'
      },
      {
        id: 'multilateral.beneficiaries',
        label: 'Bénéficiaires — multilatéraux',
        description: 'Répartition des bénéficiaires pour les projets multilatéraux uniquement.'
      }
    ]
  }
];

function sectionFromBlockId(blockId: DashboardBlockId): DashboardSectionId {
  return blockId.split('.')[0] as DashboardSectionId;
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

  return { sections, blocks };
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
  applyLegacySectorsBlockMigration(base, rawBlocks);

  if (partial.blocks) {
    for (const blockId of DASHBOARD_BLOCK_IDS) {
      if (typeof partial.blocks[blockId] === 'boolean') {
        base.blocks[blockId] = partial.blocks[blockId]!;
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

export function hasAnyVisibleBlockInSection(
  visibility: DashboardVisibility,
  sectionId: DashboardSectionId
): boolean {
  if (!isDashboardSectionVisible(visibility, sectionId)) return false;
  const section = DASHBOARD_VISIBILITY_CATALOG.find((s) => s.id === sectionId);
  if (!section) return false;
  return section.blocks.some((b) => isDashboardBlockVisible(visibility, b.id));
}

export function atLeastOneDashboardSectionVisible(visibility: DashboardVisibility): boolean {
  return DASHBOARD_SECTION_IDS.some((id) => isDashboardSectionVisible(visibility, id));
}

export function blockIdsForSection(sectionId: DashboardSectionId): DashboardBlockId[] {
  return DASHBOARD_BLOCK_IDS.filter((id) => sectionFromBlockId(id) === sectionId);
}
