/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from './types';

/**
 * Génère la liste des années disponibles à partir des dates de début et de fin
 * de tous les projets (intervalle global min → max, sans doublons, tri croissant).
 */
export function generateAvailableYears(projects: Project[]): number[] {
  let minYear: number | null = null;
  let maxYear: number | null = null;

  for (const project of projects) {
    for (const dateStr of [project.startDate, project.endDate]) {
      if (!dateStr) continue;
      const year = new Date(dateStr).getFullYear();
      if (Number.isNaN(year)) continue;
      if (minYear === null || year < minYear) minYear = year;
      if (maxYear === null || year > maxYear) maxYear = year;
    }
  }

  if (minYear === null || maxYear === null) {
    return [];
  }

  const years: number[] = [];
  for (let y = minYear; y <= maxYear; y++) {
    years.push(y);
  }
  return years;
}

/** Convertit une année sélectionnée en borne de période (dates ISO inclusives). */
export function yearToPeriodStart(year: number | ''): string {
  return year === '' ? '' : `${year}-01-01`;
}

export function yearToPeriodEnd(year: number | ''): string {
  return year === '' ? '' : `${year}-12-31`;
}
