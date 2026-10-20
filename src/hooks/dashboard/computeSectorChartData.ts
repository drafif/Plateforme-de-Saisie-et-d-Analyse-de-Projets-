/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from '../../types';

export interface SectorCountDatum {
  name: string;
  value: number;
}

function toSortedChartData(map: Record<string, number>, limit = 12): SectorCountDatum[] {
  return Object.entries(map)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function computeBilateralDomainChartData(projects: Project[]): SectorCountDatum[] {
  const map: Record<string, number> = {};
  projects.forEach((p) => {
    if (p.type !== 'bilateral') return;
    const domains = p.domains?.length ? p.domains : ['Non spécifié'];
    domains.forEach((domain) => {
      const label = domain.trim() || 'Non spécifié';
      map[label] = (map[label] || 0) + 1;
    });
  });
  return toSortedChartData(map);
}

export function computeMultilateralTypeChartData(projects: Project[]): SectorCountDatum[] {
  const map: Record<string, number> = {};
  projects.forEach((p) => {
    if (p.type !== 'multilateral') return;
    const label = p.projectType?.trim() || 'Non spécifié';
    map[label] = (map[label] || 0) + 1;
  });
  return toSortedChartData(map);
}
