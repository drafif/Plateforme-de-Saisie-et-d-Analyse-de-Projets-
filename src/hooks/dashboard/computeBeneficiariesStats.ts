/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  PREDEFINED_BENEFICIARIES,
  getActivityBeneficiaries,
  activityIntersectsPeriod,
  getBeneficiaryProjectChartKey,
  CUSTOM_BENEFICIARIES_CHART_KEY
} from '../../data';
import { Project } from '../../types';

export interface BeneficiariesStats {
  totalCount: number;
  projectChartData: Array<Record<string, string | number>>;
  projectChartKeys: string[];
  typeDistribution: Array<{ name: string; value: number }>;
  projectsWithBeneficiaries: number;
}

export function computeBeneficiariesStats(
  projects: Project[],
  periodStart: string | null,
  periodEnd: string | null
): BeneficiariesStats {
  let totalCount = 0;
  const byType: Record<string, number> = {};
  const projectChartKeys = [...PREDEFINED_BENEFICIARIES, CUSTOM_BENEFICIARIES_CHART_KEY];
  const projectChartData: Array<Record<string, string | number>> = [];

  projects.forEach((p) => {
    const projName = p.type === 'bilateral' ? (p.acronym || p.name) : p.name;
    const projectEntry: Record<string, string | number> = { name: projName, total: 0 };
    projectChartKeys.forEach((key) => {
      projectEntry[key] = 0;
    });

    p.activities.forEach((act) => {
      if (!activityIntersectsPeriod(act, periodStart, periodEnd)) return;

      getActivityBeneficiaries(act).forEach((entry) => {
        totalCount += entry.count;
        byType[entry.label] = (byType[entry.label] || 0) + entry.count;

        const chartKey = getBeneficiaryProjectChartKey(entry.label);
        if (typeof projectEntry[chartKey] === 'number') {
          projectEntry[chartKey] = (projectEntry[chartKey] as number) + entry.count;
        }
        projectEntry.total = (projectEntry.total as number) + entry.count;
      });
    });

    if ((projectEntry.total as number) > 0) {
      projectChartData.push(projectEntry);
    }
  });

  projectChartData.sort((a, b) => (b.total as number) - (a.total as number));

  const typeDistribution = Object.entries(byType)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return {
    totalCount,
    projectChartData,
    projectChartKeys,
    typeDistribution,
    projectsWithBeneficiaries: projectChartData.length
  };
}
