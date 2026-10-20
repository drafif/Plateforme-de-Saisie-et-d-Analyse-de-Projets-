/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from '../../types';
import { isValidCurrencyCode, normalizeCurrencyCode } from '../../utils/currencyLabels';

export function hasDeclaredBudgetTND(project: Project): boolean {
  return typeof project.budgetTND === 'number' && project.budgetTND > 0;
}

export function computeAverageBudgetTND(projects: Project[], totalTND: number): number {
  const projectsWithBudget = projects.filter(hasDeclaredBudgetTND).length;
  return projectsWithBudget > 0 ? Math.round(totalTND / projectsWithBudget) : 0;
}

export function resolveBudgetCurrencyKey(project: Project): string | null {
  const amount = project.budgetDevise;
  if (amount == null || amount <= 0) return null;
  const code = normalizeCurrencyCode(project.budgetCurrencySymbol?.trim() || '');
  if (!isValidCurrencyCode(code)) return null;
  return code;
}

export function aggregateForeignCurrencyBySymbol(projects: Project[]): Record<string, number> {
  const devises: Record<string, number> = {};
  projects.forEach((p) => {
    const key = resolveBudgetCurrencyKey(p);
    if (!key || !p.budgetDevise) return;
    devises[key] = (devises[key] || 0) + p.budgetDevise;
  });
  return devises;
}

export function foreignCurrencyChartData(
  devises: Record<string, number>
): Array<{ name: string; value: number }> {
  return Object.entries(devises)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}
