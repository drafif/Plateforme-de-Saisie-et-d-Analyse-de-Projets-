/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { Project, ProjectMultilateral } from '../types';
import { computeMaterialsStats } from './dashboard/computeMaterialsStats';
import { computeBeneficiariesStats } from './dashboard/computeBeneficiariesStats';
import { getProjectCompletionRate } from './dashboard/projectMetrics';
import { computeMultilateralTypeChartData } from './dashboard/computeSectorChartData';

function asMultilateral(projects: Project[]): ProjectMultilateral[] {
  return projects.filter((p): p is ProjectMultilateral => p.type === 'multilateral');
}

function completionTranche(pct: number): string {
  if (pct <= 25) return '0-25% (Démarrage)';
  if (pct <= 50) return '26-50% (En cours)';
  if (pct <= 75) return '51-75% (Avancé)';
  return '76-100% (Finalisation)';
}

export function useMultilateralKPIs(
  projects: Project[],
  periodStart: string | null,
  periodEnd: string | null
) {
  const multilateralProjects = useMemo(() => asMultilateral(projects), [projects]);

  const localization = useMemo(() => {
    let national = 0;
    let local = 0;
    const govMap: Record<string, number> = {};
    const delegations = new Set<string>();
    const municipalities = new Set<string>();

    multilateralProjects.forEach((p) => {
      if (p.localizationType === 'national') national++;
      else local++;

      // Un projet compte une fois par gouvernorat, même avec plusieurs municipalités
      new Set<string>(p.locations.map((l) => l.governorate).filter(Boolean)).forEach((governorate) => {
        govMap[governorate] = (govMap[governorate] || 0) + 1;
      });
      // Clé avec le gouvernorat : des délégations et municipalités portent le même nom
      p.locations.forEach((l) => {
        if (l.delegation) delegations.add(`${l.governorate}|${l.delegation}`);
        if (l.municipality) municipalities.add(`${l.governorate}|${l.municipality}`);
      });
    });

    const total = multilateralProjects.length;
    return {
      national,
      local,
      nationalPct: total > 0 ? Math.round((national / total) * 100) : 0,
      localPct: total > 0 ? Math.round((local / total) * 100) : 0,
      governorateData: Object.entries(govMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10),
      territorialCoverage: {
        delegations: delegations.size,
        municipalities: municipalities.size
      }
    };
  }, [multilateralProjects]);

  const governance = useMemo(() => {
    let sumCompletion = 0;
    const financialMap: Record<string, number> = {};
    const implementationMap: Record<string, number> = {};

    multilateralProjects.forEach((p) => {
      sumCompletion += getProjectCompletionRate(p);
      const fin = p.financialPartner?.trim();
      const impl = p.implementationPartner?.trim();
      if (fin) financialMap[fin] = (financialMap[fin] || 0) + 1;
      if (impl) implementationMap[impl] = (implementationMap[impl] || 0) + 1;
    });

    const count = multilateralProjects.length;
    return {
      averageCompletion: count > 0 ? Math.round(sumCompletion / count) : 0,
      topFinancial: Object.entries(financialMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5),
      topImplementation: Object.entries(implementationMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)
    };
  }, [multilateralProjects]);

  const programmatic = useMemo(() => {
    const typeMap: Record<string, number> = {};
    const targetMap: Record<string, number> = {};
    const trancheMap: Record<string, number> = {};
    let documentedObjectives = 0;

    multilateralProjects.forEach((p) => {
      const t = p.projectType?.trim() || 'Non spécifié';
      typeMap[t] = (typeMap[t] || 0) + 1;

      (p.targetGroups || []).forEach((g) => {
        const label = g.trim();
        if (label) targetMap[label] = (targetMap[label] || 0) + 1;
      });

      const tr = completionTranche(getProjectCompletionRate(p));
      trancheMap[tr] = (trancheMap[tr] || 0) + 1;

      if (p.summary?.trim() && p.objective?.trim()) documentedObjectives++;
    });

    const count = multilateralProjects.length;
    let sumResults = 0;
    multilateralProjects.forEach((p) => {
      sumResults += (p.results || []).filter((r) => r.trim()).length;
    });

    return {
      typeData: Object.entries(typeMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
      targetGroupData: Object.entries(targetMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
      completionTrancheData: Object.entries(trancheMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
      averageResultsCount: count > 0 ? Math.round((sumResults / count) * 10) / 10 : 0,
      objectivesDocumentedRate: count > 0 ? Math.round((documentedObjectives / count) * 100) : 0
    };
  }, [multilateralProjects]);

  const materialsStats = useMemo(
    () => computeMaterialsStats(multilateralProjects),
    [multilateralProjects]
  );
  const beneficiariesStats = useMemo(
    () => computeBeneficiariesStats(multilateralProjects, periodStart, periodEnd),
    [multilateralProjects, periodStart, periodEnd]
  );

  const projectTypeChartData = useMemo(
    () => computeMultilateralTypeChartData(multilateralProjects),
    [multilateralProjects]
  );

  return {
    count: multilateralProjects.length,
    localization,
    governance,
    programmatic,
    projectTypeChartData,
    materialsStats,
    beneficiariesStats
  };
}
