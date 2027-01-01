/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from '../../types';

export function getProjectDurationMonths(p: Project): number {
  if (!p.startDate || !p.endDate) return 0;
  const start = new Date(p.startDate);
  const end = new Date(p.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
  return Math.max(0, months);
}

export type TemporalStatus = 'not_started' | 'running' | 'completed';

export function getTemporalStatus(p: Project, today = new Date()): TemporalStatus {
  const start = p.startDate ? new Date(p.startDate) : null;
  const end = p.endDate ? new Date(p.endDate) : null;
  const t = today.getTime();
  if (start && t < start.getTime()) return 'not_started';
  if (end && t > end.getTime()) return 'completed';
  return 'running';
}

export function getBudgetTrancheLabel(budgetTND: number | undefined): string {
  const b = budgetTND || 0;
  if (b < 500_000) return '< 500K TND';
  if (b < 2_000_000) return '500K - 2M TND';
  if (b < 10_000_000) return '2M - 10M TND';
  return '> 10M TND';
}

/** Bailleur / source pour l’agrégation matériels : pays (bilatéral), PMO (multilatéral). */
export function getMaterialsDonorSource(project: Project): string | undefined {
  return project.type === 'bilateral' ? project.country : project.implementationPartner;
}

/** Taux de réalisation : part des activités réalisées, 0 sans activité. */
export function getActivitiesCompletionRate(
  activities: Array<Pick<Project['activities'][number], 'status'>>
): number {
  if (activities.length === 0) return 0;
  const completed = activities.filter((a) => a.status === 'réalisée').length;
  return Math.round((completed / activities.length) * 100);
}

export function getProjectCompletionRate(project: Project): number {
  return getActivitiesCompletionRate(project.activities);
}
