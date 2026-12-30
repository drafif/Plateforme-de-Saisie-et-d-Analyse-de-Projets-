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
        beneficiaries: [
          { label: 'jeune', count: 10 },
          { label: 'jeune', count: 5 },
          { label: 'enseignant', count: 3 },
        ],
      }),
      makeBilateralActivity({ id: 'a2', index: 2, beneficiaries: [] }),
      makeBilateralActivity({
        id: 'a3',
        index: 3,
        startDate: '2026-02-01',
        endDate: '2026-03-01',
        beneficiaries: [{ label: 'jeune', count: 100 }],
      }),
    ],
  }),
  makeMultilateralProject({
    activities: [makeMultilateralActivity({ beneficiaries: [{ label: 'jeune', count: 45 }] })],
  }),
];

describe('computeBeneficiariesReport', () => {
  test('agrège par catégorie, type de projet et statut sur la période', () => {
    const report = computeBeneficiariesReport(projects, '2025-01-01', '2025-12-31');

    expect(report.totalCount).toBe(63);
    expect(report.activitiesAnalyzed).toBe(3);
    expect(report.activitiesWithBeneficiaries).toBe(2);
    expect(report.categories).toEqual([
      { label: 'jeune', count: 60, activities: 2, projects: 2 },
      { label: 'enseignant', count: 3, activities: 1, projects: 1 },
    ]);
    expect(report.byProjectType.bilateral).toEqual({ count: 18, activities: 1, projects: 1 });
    expect(report.byProjectType.multilateral).toEqual({ count: 45, activities: 1, projects: 1 });
    expect(report.byStatus.réalisée).toEqual({ count: 45, activities: 1 });
    expect(report.byStatus.planifiée).toEqual({ count: 18, activities: 1 });
    expect(report.projects.map((p) => p.count)).toEqual([45, 18]);
    expect(report.activitiesWithoutBeneficiaries.map((m) => m.activity.index)).toEqual([2]);
  });

  test.each([
    ['', ''],
    ['2025-01-01', '2025-12-31'],
    ['2026-01-01', ''],
  ])('totaux identiques au bloc du dashboard (%s → %s)', (start, end) => {
    const report = computeBeneficiariesReport(projects, start, end);
    const stats = computeBeneficiariesStats(projects, start, end);

    expect(report.totalCount).toBe(stats.totalCount);
    expect(report.projects).toHaveLength(stats.projectsWithBeneficiaries);
    expect(report.categories.map((c) => ({ name: c.label, value: c.count }))).toEqual(
      stats.typeDistribution
    );
  });

  test('ignore les bénéficiaires de matériel', () => {
    const report = computeBeneficiariesReport(
      [makeBilateralProject({ activities: [], materials: [makeMaterial({ beneficiary: 'Lycée' })] })],
      '',
      ''
    );
    expect(report.totalCount).toBe(0);
    expect(report.categories).toEqual([]);
    expect(report.projectsAnalyzed).toBe(1);
  });
});
