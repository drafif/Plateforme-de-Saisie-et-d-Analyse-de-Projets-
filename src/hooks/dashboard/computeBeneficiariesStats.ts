/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Project } from '../../types';
import type { BeneficiaryTotals } from '../../utils/activityBeneficiaries';
import {
  type BeneficiariesReportCategory,
  computeBeneficiariesReport
} from './computeBeneficiariesReport';

export interface BeneficiariesStats {
  totals: BeneficiaryTotals;
  categories: BeneficiariesReportCategory[];
  /** Réels par projet, projets sans réel exclus. */
  projectChartData: Array<{ name: string; value: number }>;
  projectsWithBeneficiaries: number;
}

/** Bloc bénéficiaires du dashboard : mêmes calculs que le rapport PDF. */
export function computeBeneficiariesStats(
  projects: Project[],
  periodStart: string,
  periodEnd: string
): BeneficiariesStats {
  const report = computeBeneficiariesReport(projects, periodStart, periodEnd);
  return {
    totals: report.totals,
    categories: report.categories,
    projectChartData: report.projects
      .filter((p) => p.actual > 0)
      .map(({ project, actual }) => ({
        name: project.type === 'bilateral' ? project.acronym || project.name : project.name,
        value: actual
      })),
    projectsWithBeneficiaries: report.projects.length
  };
}
