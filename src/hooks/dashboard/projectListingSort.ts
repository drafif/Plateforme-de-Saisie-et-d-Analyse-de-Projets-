/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from '../../types';
import { getProjectCompletionRate } from './projectMetrics';
import { getProjectDisplayCode } from '../../projectDisplayCode';
import { getProjectListingPartnerLines } from './projectListingPartners';

export type ListingSortField =
  | 'code'
  | 'type'
  | 'partners'
  | 'budgetTND'
  | 'startDate'
  | 'activities';

export type SortOrder = 'asc' | 'desc';

export function getProjectSortValue(project: Project, field: ListingSortField): string | number {
  switch (field) {
    case 'code':
      return (project.acronym || project.name || getProjectDisplayCode(project)).toLowerCase();
    case 'type':
      return project.type;
    case 'partners':
      return getProjectListingPartnerLines(project).line1.toLowerCase();
    case 'budgetTND':
      return project.budgetTND || 0;
    case 'startDate':
      return project.startDate || '';
    case 'activities':
      return getProjectCompletionRate(project) * 10000 + project.activities.length;
    default:
      return '';
  }
}

export function compareProjects(
  a: Project,
  b: Project,
  field: ListingSortField,
  order: SortOrder
): number {
  const valA = getProjectSortValue(a, field);
  const valB = getProjectSortValue(b, field);
  if (valA < valB) return order === 'asc' ? -1 : 1;
  if (valA > valB) return order === 'asc' ? 1 : -1;
  return 0;
}

export function sortProjectListing(
  projects: Project[],
  field: ListingSortField,
  order: SortOrder
): Project[] {
  return [...projects].sort((a, b) => compareProjects(a, b, field, order));
}
