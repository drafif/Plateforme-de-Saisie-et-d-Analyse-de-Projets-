import {
  buildDefaultDashboardVisibility,
  mergeDashboardVisibility,
} from '../../dashboard/dashboardVisibilityDefaults';

describe('dashboardVisibilityDefaults', () => {
  test('mergeDashboardVisibility applique true par défaut', () => {
    const merged = mergeDashboardVisibility(null);
    expect(merged.sections.common).toBe(true);
    expect(merged.blocks['common.financial']).toBe(true);
    expect(merged.kpis['common.financial.budgetTotal']).toBe(true);
  });

  test('mergeDashboardVisibility conserve les overrides partiels', () => {
    const merged = mergeDashboardVisibility({
      sections: { common: false, bilateral: true, multilateral: true },
      blocks: { 'common.financial': false },
    });
    expect(merged.sections.common).toBe(false);
    expect(merged.blocks['common.financial']).toBe(false);
    expect(merged.blocks['common.temporal']).toBe(true);
  });

  test('migration common.sectors vers bilateral.domains et multilateral.projectTypes', () => {
    const merged = mergeDashboardVisibility({
      blocks: { 'common.sectors': false },
    });
    expect(merged.blocks['bilateral.domains']).toBe(false);
    expect(merged.blocks['multilateral.projectTypes']).toBe(false);
  });
});

describe('buildDefaultDashboardVisibility', () => {
  test('toutes les sections, blocs et KPI sont visibles', () => {
    const v = buildDefaultDashboardVisibility();
    expect(Object.values(v.sections).every(Boolean)).toBe(true);
    expect(Object.values(v.blocks).every(Boolean)).toBe(true);
    expect(Object.values(v.kpis).every(Boolean)).toBe(true);
  });
});
