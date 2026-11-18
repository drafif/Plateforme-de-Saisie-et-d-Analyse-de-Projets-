/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { Project, ProjectBilateral } from '../types';
import { computeMaterialsStats } from './dashboard/computeMaterialsStats';
import { computeBeneficiariesStats } from './dashboard/computeBeneficiariesStats';
import { computeBilateralDomainChartData } from './dashboard/computeSectorChartData';

function asBilateral(projects: Project[]): ProjectBilateral[] {
  return projects.filter((p): p is ProjectBilateral => p.type === 'bilateral');
}

export function useBilateralKPIs(
  projects: Project[],
  periodStart: string | null,
  periodEnd: string | null
) {
  const bilateralProjects = useMemo(() => asBilateral(projects), [projects]);

  const geographic = useMemo(() => {
    const continentMap: Record<string, number> = {};
    const countryMap: Record<string, number> = {};

    bilateralProjects.forEach((p) => {
      const c = p.continent?.trim() || 'Non spécifié';
      continentMap[c] = (continentMap[c] || 0) + 1;
      const country = p.country?.trim() || 'Non spécifié';
      countryMap[country] = (countryMap[country] || 0) + 1;
    });

    const continentTotal = bilateralProjects.length;
    const continentData = Object.entries(continentMap)
      .map(([name, value]) => ({
        name,
        value,
        sharePct: continentTotal > 0 ? Math.round((value / continentTotal) * 100) : 0
      }))
      .sort((a, b) => b.value - a.value);

    const topCountries = Object.entries(countryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    return {
      continentData,
      topCountries,
      uniqueCountries: Object.keys(countryMap).filter((k) => k !== 'Non spécifié').length
    };
  }, [bilateralProjects]);

  const partnership = useMemo(() => {
    const foreignMap: Record<string, number> = {};
    const tunisianMap: Record<string, number> = {};
    const pairs = new Set<string>();

    bilateralProjects.forEach((p) => {
      const fp = p.foreignPartner?.trim();
      const tp = p.tunisianPartner?.trim();
      if (fp) foreignMap[fp] = (foreignMap[fp] || 0) + 1;
      if (tp) tunisianMap[tp] = (tunisianMap[tp] || 0) + 1;
      if (fp && tp) pairs.add(`${tp}|||${fp}`);
    });

    const topForeign = Object.entries(foreignMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const topTunisian = Object.entries(tunisianMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return {
      topForeign,
      topTunisian,
      uniquePartnershipPairs: pairs.size
    };
  }, [bilateralProjects]);

  const materialsStats = useMemo(
    () => computeMaterialsStats(bilateralProjects),
    [bilateralProjects]
  );
  const beneficiariesStats = useMemo(
    () => computeBeneficiariesStats(bilateralProjects, periodStart, periodEnd),
    [bilateralProjects, periodStart, periodEnd]
  );

  const domainChartData = useMemo(
    () => computeBilateralDomainChartData(bilateralProjects),
    [bilateralProjects]
  );

  return {
    count: bilateralProjects.length,
    geographic,
    partnership,
    domainChartData,
    materialsStats,
    beneficiariesStats
  };
}
