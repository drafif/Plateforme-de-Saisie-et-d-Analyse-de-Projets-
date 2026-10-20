/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  aggregateForeignCurrencyBySymbol,
  computeAverageBudgetTND,
  foreignCurrencyChartData,
  hasDeclaredBudgetTND,
  resolveBudgetCurrencyKey
} from '../../hooks/dashboard/commonFinancialMetrics';
import { Project } from '../../types';

function bilateral(partial: Partial<Project> & { budgetTND?: number }): Project {
  return {
    id: '1',
    type: 'bilateral',
    name: 'Test',
    acronym: 'T',
    projectType: 'A',
    continent: 'Afrique',
    country: 'TN',
    startDate: '2024-01-01',
    endDate: '2025-01-01',
    durationString: '12 mois',
    tunisianPartner: 'A',
    foreignPartner: 'B',
    domains: [],
    activities: [],
    materials: [],
    createdAt: '2024-01-01',
    ...partial
  } as Project;
}

describe('commonFinancialMetrics', () => {
  it('hasDeclaredBudgetTND ignores missing or zero budgets', () => {
    expect(hasDeclaredBudgetTND(bilateral({ budgetTND: undefined }))).toBe(false);
    expect(hasDeclaredBudgetTND(bilateral({ budgetTND: 0 }))).toBe(false);
    expect(hasDeclaredBudgetTND(bilateral({ budgetTND: 1000 }))).toBe(true);
  });

  it('computeAverageBudgetTND divides only by projects with declared budget', () => {
    const projects = [
      bilateral({ id: 'a', budgetTND: 1_000_000 }),
      bilateral({ id: 'b', budgetTND: 3_000_000 }),
      bilateral({ id: 'c', budgetTND: undefined })
    ];
    expect(computeAverageBudgetTND(projects, 4_000_000)).toBe(2_000_000);
    expect(computeAverageBudgetTND([], 0)).toBe(0);
  });

  it('resolveBudgetCurrencyKey requires positive amount and valid ISO code', () => {
    expect(resolveBudgetCurrencyKey(bilateral({ budgetCurrencySymbol: 'USD', budgetDevise: 100 }))).toBe(
      'USD'
    );
    expect(resolveBudgetCurrencyKey(bilateral({ budgetDevise: 50 }))).toBe(null);
    expect(resolveBudgetCurrencyKey(bilateral({ budgetDevise: 0, budgetCurrencySymbol: 'EUR' }))).toBe(null);
  });

  it('aggregateForeignCurrencyBySymbol ignores invalid or missing currency', () => {
    const projects = [
      bilateral({ budgetDevise: 100, budgetCurrencySymbol: 'EUR' }),
      bilateral({ id: '2', budgetDevise: 50, budgetCurrencySymbol: undefined }),
      bilateral({ id: '3', budgetDevise: 25, budgetCurrencySymbol: 'EUR' })
    ];
    const map = aggregateForeignCurrencyBySymbol(projects);
    expect(map.EUR).toBe(125);
    expect(Object.keys(map)).toEqual(['EUR']);
  });

  it('foreignCurrencyChartData sorts descending by value', () => {
    const chart = foreignCurrencyChartData({ EUR: 10, USD: 100 });
    expect(chart[0].name).toBe('USD');
    expect(chart[1].name).toBe('EUR');
  });
});
