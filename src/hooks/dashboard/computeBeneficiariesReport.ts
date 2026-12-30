/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { activityIntersectsPeriod, getActivityBeneficiaries } from '../../data';
import type { ActivityBeneficiary, Project } from '../../types';

type ActivityStatus = Project['activities'][number]['status'];

export interface BeneficiariesReportBreakdown {
  count: number;
  activities: number;
}

export interface BeneficiariesReportCategory extends BeneficiariesReportBreakdown {
  label: string;
  projects: number;
}

export interface BeneficiariesReportActivity {
  index: number;
  label: string;
  status: ActivityStatus;
  startDate: string;
  endDate: string;
  beneficiaries: ActivityBeneficiary[];
  total: number;
}

export interface BeneficiariesReportProject extends BeneficiariesReportBreakdown {
  project: Project;
  categories: ActivityBeneficiary[];
  /** Activités de la période ayant au moins un bénéficiaire. */
  details: BeneficiariesReportActivity[];
}

export interface BeneficiariesReport {
  totalCount: number;
  /** Projets examinés, avec ou sans bénéficiaire. */
  projectsAnalyzed: number;
  /** Activités de la période, avec ou sans bénéficiaire. */
  activitiesAnalyzed: number;
  activitiesWithBeneficiaries: number;
  categories: BeneficiariesReportCategory[];
  byProjectType: Record<Project['type'], BeneficiariesReportBreakdown & { projects: number }>;
  byStatus: Record<ActivityStatus, BeneficiariesReportBreakdown>;
  projects: BeneficiariesReportProject[];
  activitiesWithoutBeneficiaries: Array<{ project: Project; activity: BeneficiariesReportActivity }>;
}

function toSortedCategories(counts: Map<string, number>): ActivityBeneficiary[] {
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'));
}

/**
 * Données du rapport de répartition des bénéficiaires d'ACTIVITÉS.
 * Les bénéficiaires de matériel (`Material.beneficiary`) sont une entité distincte, jamais lue ici.
 */
export function computeBeneficiariesReport(
  projects: Project[],
  periodStart: string,
  periodEnd: string
): BeneficiariesReport {
  const report: BeneficiariesReport = {
    totalCount: 0,
    projectsAnalyzed: projects.length,
    activitiesAnalyzed: 0,
    activitiesWithBeneficiaries: 0,
    categories: [],
    byProjectType: {
      bilateral: { count: 0, activities: 0, projects: 0 },
      multilateral: { count: 0, activities: 0, projects: 0 }
    },
    byStatus: {
      réalisée: { count: 0, activities: 0 },
      planifiée: { count: 0, activities: 0 }
    },
    projects: [],
    activitiesWithoutBeneficiaries: []
  };
  const categories = new Map<string, BeneficiariesReportCategory>();

  projects.forEach((project) => {
    const projectCounts = new Map<string, number>();
    const details: BeneficiariesReportActivity[] = [];

    project.activities.forEach((act) => {
      if (!activityIntersectsPeriod(act, periodStart, periodEnd)) return;
      report.activitiesAnalyzed += 1;

      // Une catégorie saisie deux fois dans une activité est regroupée.
      const activityCounts = new Map<string, number>();
      getActivityBeneficiaries(act).forEach(({ label, count }) => {
        activityCounts.set(label, (activityCounts.get(label) ?? 0) + count);
      });
      const beneficiaries = toSortedCategories(activityCounts);
      const total = beneficiaries.reduce((sum, b) => sum + b.count, 0);
      const activity: BeneficiariesReportActivity = {
        index: act.index,
        label: act.label,
        status: act.status,
        startDate: act.startDate,
        endDate: act.endDate,
        beneficiaries,
        total
      };

      if (total === 0) {
        report.activitiesWithoutBeneficiaries.push({ project, activity });
        return;
      }

      details.push(activity);
      beneficiaries.forEach(({ label, count }) => {
        const category = categories.get(label) ?? { label, count: 0, activities: 0, projects: 0 };
        category.count += count;
        category.activities += 1;
        if (!projectCounts.has(label)) category.projects += 1;
        categories.set(label, category);
        projectCounts.set(label, (projectCounts.get(label) ?? 0) + count);
      });

      const status = report.byStatus[act.status];
      status.count += total;
      status.activities += 1;
    });

    if (details.length === 0) return;

    const count = details.reduce((sum, a) => sum + a.total, 0);
    report.totalCount += count;
    report.activitiesWithBeneficiaries += details.length;
    const type = report.byProjectType[project.type];
    type.count += count;
    type.activities += details.length;
    type.projects += 1;
    report.projects.push({
      project,
      count,
      activities: details.length,
      categories: toSortedCategories(projectCounts),
      details: details.sort((a, b) => a.index - b.index)
    });
  });

  report.projects.sort((a, b) => b.count - a.count);
  report.categories = [...categories.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr')
  );
  return report;
}
