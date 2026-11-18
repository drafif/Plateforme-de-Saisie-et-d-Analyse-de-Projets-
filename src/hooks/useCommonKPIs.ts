/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { Project } from '../types';
import { computeMaterialsStats } from './dashboard/computeMaterialsStats';
import { computeBeneficiariesStats } from './dashboard/computeBeneficiariesStats';
import {
  aggregateForeignCurrencyBySymbol,
  computeAverageBudgetTND,
  foreignCurrencyChartData,
  hasDeclaredBudgetTND
} from './dashboard/commonFinancialMetrics';
import {
  getBudgetTrancheLabel,
  getProjectDurationMonths,
  getTemporalStatus
} from './dashboard/projectMetrics';

export function useCommonKPIs(
  projects: Project[],
  periodStart: string | null,
  periodEnd: string | null
) {
  const financial = useMemo(() => {
    let totalTND = 0;
    let bilateralTND = 0;
    let multilateralTND = 0;
    const tranches: Record<string, number> = {};
    let projectsWithBudget = 0;

    projects.forEach((p) => {
      const b = p.budgetTND || 0;
      totalTND += b;
      if (p.type === 'bilateral') bilateralTND += b;
      else multilateralTND += b;

      if (hasDeclaredBudgetTND(p)) projectsWithBudget++;

      const tranche = getBudgetTrancheLabel(p.budgetTND);
      tranches[tranche] = (tranches[tranche] || 0) + 1;
    });

    const devises = aggregateForeignCurrencyBySymbol(projects);

    return {
      totalTND,
      averageTND: computeAverageBudgetTND(projects, totalTND),
      projectsWithBudget,
      bilateralTND,
      multilateralTND,
      devises,
      currencyChartData: foreignCurrencyChartData(devises),
      trancheData: Object.entries(tranches)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
      financialChartData: [
        { name: 'Projets Bilatéraux', value: bilateralTND },
        { name: 'Projets Multilatéraux', value: multilateralTND }
      ].filter((item) => item.value > 0)
    };
  }, [projects]);

  const temporal = useMemo(() => {
    let bilateral = 0;
    let multilateral = 0;
    let notStarted = 0;
    let running = 0;
    let completed = 0;
    let sumMonths = 0;
    const startYearMap: Record<string, number> = {};
    let upcomingEnd = 0;

    const now = new Date();
    const sixMonthsLater = new Date(now);
    sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);

    projects.forEach((p) => {
      if (p.type === 'bilateral') bilateral++;
      else multilateral++;

      const status = getTemporalStatus(p, now);
      if (status === 'not_started') notStarted++;
      else if (status === 'running') running++;
      else completed++;

      sumMonths += getProjectDurationMonths(p);

      if (p.startDate) {
        const y = String(new Date(p.startDate).getFullYear());
        if (!Number.isNaN(Number(y))) {
          startYearMap[y] = (startYearMap[y] || 0) + 1;
        }
      }

      if (p.endDate) {
        const end = new Date(p.endDate);
        if (!Number.isNaN(end.getTime()) && end >= now && end <= sixMonthsLater) {
          upcomingEnd++;
        }
      }
    });

    const total = projects.length;
    const projectCountByTypeChartData = [
      { name: 'Projets Bilatéraux', value: bilateral },
      { name: 'Projets Multilatéraux', value: multilateral }
    ]
      .filter((item) => item.value > 0)
      .map((item) => ({
        ...item,
        sharePct: total > 0 ? Math.round((item.value / total) * 100) : 0
      }));

    return {
      total,
      bilateral,
      multilateral,
      bilRatio: total > 0 ? Math.round((bilateral / total) * 100) : 0,
      mulRatio: total > 0 ? Math.round((multilateral / total) * 100) : 0,
      projectCountByTypeChartData,
      averageDurationMonths: total > 0 ? Math.round((sumMonths / total) * 10) / 10 : 0,
      notStarted,
      running,
      completed,
      startYearData: Object.entries(startYearMap)
        .map(([name, value]) => ({ name, value: Number(name), count: value }))
        .sort((a, b) => a.value - b.value),
      upcomingEndWithin6Months: upcomingEnd
    };
  }, [projects]);

  const activities = useMemo(() => {
    let totalActivities = 0;
    let completedActivities = 0;

    projects.forEach((p) => {
      p.activities.forEach((act) => {
        totalActivities++;
        if (act.status === 'réalisée') completedActivities++;
      });
    });

    const planned = totalActivities - completedActivities;
    return {
      totalActivities,
      completedActivities,
      plannedActivities: planned,
      activityRate:
        totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0,
      averagePerProject: projects.length > 0 ? Math.round(totalActivities / projects.length) : 0,
      statusChartData: [
        { name: 'Réalisées', value: completedActivities },
        { name: 'Planifiées', value: planned }
      ].filter((d) => d.value > 0)
    };
  }, [projects]);

  const materialsStats = useMemo(() => computeMaterialsStats(projects), [projects]);
  const beneficiariesStats = useMemo(
    () => computeBeneficiariesStats(projects, periodStart, periodEnd),
    [projects, periodStart, periodEnd]
  );

  return {
    financial,
    temporal,
    activities,
    materialsStats,
    beneficiariesStats
  };
}
