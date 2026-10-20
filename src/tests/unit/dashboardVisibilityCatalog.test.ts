/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  DEFAULT_DASHBOARD_VISIBILITY,
  blockIdsForSection,
  isDashboardBlockVisible,
  isDashboardSectionVisible,
  mergeDashboardVisibility,
} from '../../dashboard/dashboardVisibilityCatalog';

describe('dashboardVisibilityCatalog', () => {
  test('mergeDashboardVisibility remplit les clés manquantes', () => {
    const merged = mergeDashboardVisibility({});
    expect(merged.sections.common).toBe(true);
    expect(merged.blocks['bilateral.geography']).toBe(true);
    expect(merged.blocks['bilateral.domains']).toBe(true);
    expect(merged.blocks['multilateral.projectTypes']).toBe(true);
  });

  test('migration common.sectors vers domains et projectTypes', () => {
    const merged = mergeDashboardVisibility({
      blocks: { 'common.sectors': false } as Record<string, boolean>,
    });
    expect(merged.blocks['bilateral.domains']).toBe(false);
    expect(merged.blocks['multilateral.projectTypes']).toBe(false);
  });

  test('section masquée masque tous les blocs enfants', () => {
    const v = mergeDashboardVisibility({
      sections: { common: false, bilateral: true, multilateral: true },
    });
    expect(isDashboardSectionVisible(v, 'common')).toBe(false);
    expect(isDashboardBlockVisible(v, 'common.financial')).toBe(false);
  });

  test('bloc masqué individuellement', () => {
    const v = {
      ...DEFAULT_DASHBOARD_VISIBILITY,
      blocks: { ...DEFAULT_DASHBOARD_VISIBILITY.blocks, 'bilateral.domains': false },
    };
    expect(isDashboardBlockVisible(v, 'bilateral.domains')).toBe(false);
    expect(isDashboardBlockVisible(v, 'common.financial')).toBe(true);
  });

  test('blockIdsForSection bilateral inclut domains', () => {
    const ids = blockIdsForSection('bilateral');
    expect(ids).toContain('bilateral.domains');
    expect(ids).not.toContain('common.sectors' as never);
  });
});
