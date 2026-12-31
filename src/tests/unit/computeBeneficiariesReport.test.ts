/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { computeBeneficiariesReport } from '../../hooks/dashboard/computeBeneficiariesReport';
import { computeBeneficiariesStats } from '../../hooks/dashboard/computeBeneficiariesStats';
import {
  makeBilateralActivity,
  makeBilateralProject,
  makeMaterial,
  makeMultilateralActivity,
  makeMultilateralProject,
} from './fixtures/projects';

const projects = [
  makeBilateralProject({
    activities: [
      makeBilateralActivity({
        id: 'a1',
        index: 1,
        status: 'réalisée',
        beneficiaries: [
          { label: 'jeune', planned: 20, actual: 10 },
          { label: 'jeune', planned: 0, actual: 5 },
          { label: 'enseignant', planned: null, actual: 3 },
        ],
      }),
      makeBilateralActivity({ id: 'a2', index: 2, beneficiaries: [] }),
      makeBilateralActivity({
        id: 'a3',
        index: 3,
        startDate: '2026-02-01',
        endDate: '2026-03-01',
        beneficiaries: [{ label: 'jeune', planned: 100, actual: null }],
      }),
      makeBilateralActivity({
        id: 'a4',
        index: 4,
        startDate: '',
        endDate: '',
        beneficiaries: [{ label: 'jeune', planned: 7, actual: null }],
      }),
    ],
  }),
  makeMultilateralProject(),
];

describe('computeBeneficiariesReport', () => {
  test('totalise réels et prévus des seules activités réalisées de la période', () => {
    const report = computeBeneficiariesReport(projects, '2025-01-01', '2025-12-31');

    // Prévu inconnu (enseignant) : compté dans les réels, pas dans les prévus
    expect(report.totals).toEqual({
      actual: 63,
      planned: 60,
      actualWithoutPlan: 3,
    });
    expect(report.activitiesAnalyzed).toBe(4);
    expect(report.activitiesWithBeneficiaries).toBe(3);
    expect(report.categories).toEqual([
      { label: 'jeune', actual: 60, planned: 60, actualWithoutPlan: 0, activities: 3, projects: 2 },
      { label: 'enseignant', actual: 3, planned: null, actualWithoutPlan: 3, activities: 1, projects: 1 },
    ]);
    expect(report.byProjectType.bilateral).toMatchObject({ actual: 18, planned: 20, activities: 2, projects: 1 });
    expect(report.byProjectType.multilateral).toMatchObject({ actual: 45, planned: 40, activities: 1, projects: 1 });
    expect(report.activitiesByStatus).toEqual({ réalisée: 2, planifiée: 1 });
    expect(report.projects.map((p) => p.actual)).toEqual([45, 18]);
    expect(report.activitiesWithoutBeneficiaries.map((m) => m.activity.index)).toEqual([2]);
  });

  test('une activité sans date suit la période de son projet', () => {
    const report = computeBeneficiariesReport(projects, '2026-01-01', '2026-12-31');
    expect(report.totals).toEqual({ actual: 0, planned: null, actualWithoutPlan: 0 });
    expect(report.projects[0].details[0].beneficiaries[0].planned).toBe(100);
    expect(report.activitiesAnalyzed).toBe(1);
  });

  test.each([
    ['', ''],
    ['2025-01-01', '2025-12-31'],
    ['2026-01-01', ''],
  ])('totaux identiques au bloc du dashboard (%s → %s)', (start, end) => {
    const report = computeBeneficiariesReport(projects, start, end);
    const stats = computeBeneficiariesStats(projects, start, end);

    expect(stats.totals).toEqual(report.totals);
    expect(report.projects).toHaveLength(stats.projectsWithBeneficiaries);
    expect(stats.projectChartData.reduce((sum, p) => sum + p.value, 0)).toBe(report.totals.actual);
  });

  test('ignore les bénéficiaires de matériel', () => {
    const report = computeBeneficiariesReport(
      [makeBilateralProject({ activities: [], materials: [makeMaterial({ beneficiary: 'Lycée' })] })],
      '',
      ''
    );
    expect(report.totals.actual).toBe(0);
    expect(report.categories).toEqual([]);
    expect(report.projectsAnalyzed).toBe(1);
  });
});
