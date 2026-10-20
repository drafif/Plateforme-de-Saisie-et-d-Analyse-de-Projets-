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

const LEGACY_COMMON_SECTORS_BLOCK = 'common.sectors';

export type DashboardSectionId = (typeof DASHBOARD_SECTION_IDS)[number];
export type DashboardBlockId = (typeof DASHBOARD_BLOCK_IDS)[number];

export interface DashboardVisibility {
  sections: Record<DashboardSectionId, boolean>;
  blocks: Record<DashboardBlockId, boolean>;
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

export function mergeDashboardVisibility(raw: unknown): DashboardVisibility {
  const base = buildDefaultDashboardVisibility();
  if (!raw || typeof raw !== 'object') return base;

  const partial = raw as {
    sections?: Partial<Record<DashboardSectionId, boolean>>;
    blocks?: Partial<Record<DashboardBlockId, boolean>> & Record<string, boolean | undefined>;
  };

  if (partial.sections) {
    for (const sectionId of DASHBOARD_SECTION_IDS) {
      if (typeof partial.sections[sectionId] === 'boolean') {
        base.sections[sectionId] = partial.sections[sectionId]!;
      }
    }
  }

  const rawBlocks = partial.blocks ?? {};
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

export function atLeastOneDashboardSectionVisible(visibility: DashboardVisibility): boolean {
  return DASHBOARD_SECTION_IDS.some((id) => visibility.sections[id] !== false);
}
