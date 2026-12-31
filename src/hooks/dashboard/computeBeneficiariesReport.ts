/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { activityIntersectsPeriod, getActivityBeneficiaries } from '../../data';
import type { ActivityBeneficiary, ActivityStatus, Project } from '../../types';
import {
  type BeneficiaryRow,
  type BeneficiaryTotals,
  computeBeneficiaryTotals,
  toBeneficiaryRows
} from '../../utils/activityBeneficiaries';

export interface BeneficiariesReportBreakdown extends BeneficiaryTotals {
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
}

export interface BeneficiariesReportProject extends BeneficiariesReportBreakdown {
  project: Project;
  /** Activités de la période ayant au moins un bénéficiaire. */
  details: BeneficiariesReportActivity[];
}

export interface BeneficiariesReport {
  totals: BeneficiaryTotals;
  /** Projets examinés, avec ou sans bénéficiaire. */
  projectsAnalyzed: number;
  /** Activités de la période, avec ou sans bénéficiaire. */
  activitiesAnalyzed: number;
  activitiesWithBeneficiaries: number;
  categories: BeneficiariesReportCategory[];
  byProjectType: Record<Project['type'], BeneficiariesReportBreakdown & { projects: number }>;
  /** Activités ayant au moins un bénéficiaire, par statut. */
  activitiesByStatus: Record<ActivityStatus, number>;
  projects: BeneficiariesReportProject[];
  activitiesWithoutBeneficiaries: Array<{ project: Project; activity: BeneficiariesReportActivity }>;
}

const sum = (a: number | null, b: number | null) =>
  a === null || b === null ? null : a + b;

/** Une catégorie saisie deux fois dans une activité est regroupée. */
function mergeByLabel(beneficiaries: ActivityBeneficiary[]): ActivityBeneficiary[] {
  const merged = new Map<string, ActivityBeneficiary>();
  beneficiaries.forEach((b) => {
    const known = merged.get(b.label);
    merged.set(
      b.label,
      known
        ? { ...b, planned: sum(known.planned, b.planned), actual: sum(known.actual, b.actual) }
        : b
    );
  });
  return [...merged.values()];
}

function byHeadcount(a: BeneficiaryTotals, b: BeneficiaryTotals): number {
  return b.actual - a.actual;
}

/**
 * Données du rapport de répartition des bénéficiaires d'ACTIVITÉS : réels des activités
 * réalisées et leurs prévus. L'écart se lit par activité, dans le registre.
 * Les bénéficiaires de matériel (`Material.beneficiary`) sont une entité distincte, jamais lue ici.
 */
export function computeBeneficiariesReport(
  projects: Project[],
  periodStart: string,
  periodEnd: string
): BeneficiariesReport {
  let activitiesAnalyzed = 0;
  const activitiesWithoutBeneficiaries: BeneficiariesReport['activitiesWithoutBeneficiaries'] = [];
  const reportProjects: BeneficiariesReportProject[] = [];
  const categories = new Map<
    string,
    { rows: BeneficiaryRow[]; projectIds: Set<string> }
  >();

  projects.forEach((project) => {
    const details: BeneficiariesReportActivity[] = [];

    project.activities.forEach((act) => {
      if (!activityIntersectsPeriod(act, periodStart, periodEnd, project)) return;
      activitiesAnalyzed += 1;

      const activity: BeneficiariesReportActivity = {
        index: act.index,
        label: act.label,
        status: act.status,
        startDate: act.startDate,
        endDate: act.endDate,
        beneficiaries: mergeByLabel(getActivityBeneficiaries(act))
      };
      if (activity.beneficiaries.length === 0) {
        activitiesWithoutBeneficiaries.push({ project, activity });
        return;
      }

      details.push(activity);
      toBeneficiaryRows([activity]).forEach((row) => {
        const category = categories.get(row.label) ?? { rows: [], projectIds: new Set() };
        category.rows.push(row);
        category.projectIds.add(project.id);
        categories.set(row.label, category);
      });
    });

    if (details.length === 0) return;
    reportProjects.push({
      project,
      ...computeBeneficiaryTotals(toBeneficiaryRows(details)),
      activities: details.length,
      details: details.sort((a, b) => a.index - b.index)
    });
  });

  const allDetails = reportProjects.flatMap((p) => p.details);
  const breakdownByType = (type: Project['type']) => {
    const matching = reportProjects.filter((p) => p.project.type === type);
    const details = matching.flatMap((p) => p.details);
    return {
      ...computeBeneficiaryTotals(toBeneficiaryRows(details)),
      activities: details.length,
      projects: matching.length
    };
  };
  const countStatus = (status: ActivityStatus) =>
    allDetails.filter((a) => a.status === status).length;

  return {
    totals: computeBeneficiaryTotals(toBeneficiaryRows(allDetails)),
    projectsAnalyzed: projects.length,
    activitiesAnalyzed,
    activitiesWithBeneficiaries: allDetails.length,
    categories: [...categories]
      .map(([label, { rows, projectIds }]) => ({
        label,
        ...computeBeneficiaryTotals(rows),
        activities: rows.length,
        projects: projectIds.size
      }))
      .sort((a, b) => byHeadcount(a, b) || a.label.localeCompare(b.label, 'fr')),
    byProjectType: {
      bilateral: breakdownByType('bilateral'),
      multilateral: breakdownByType('multilateral')
    },
    activitiesByStatus: {
      réalisée: countStatus('réalisée'),
      planifiée: countStatus('planifiée')
    },
    projects: reportProjects.sort(byHeadcount),
    activitiesWithoutBeneficiaries
  };
}
