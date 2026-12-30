/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  normalizeProjectForeignBudget,
  parseForeignBudgetInput
} from '../../utils/currencyLabels';
import { addReferentialValue } from '../../referentialUtils';
import { DEFAULT_DASHBOARD_VISIBILITY } from '../../dashboard/dashboardVisibilityCatalog';
import type { AdminSettings } from '../../types';

const baseSettings: AdminSettings = {
  bilateralTypes: ['A'],
  bilateralDomains: ['B'],
  multilateralTypes: ['C'],
  multilateralTargetGroups: ['D'],
  budgetCurrencies: ['EUR'],
  tunisianPartners: [],
  foreignPartners: [],
  implementationPartners: [],
  financialPartners: [],
  projectManagers: [],
  contactNames: [],
  responsibleDepartments: [],
  multilateralEmails: [],
  materialBeneficiaries: [],
  dashboardVisibility: DEFAULT_DASHBOARD_VISIBILITY,
};

describe('project foreign budget helpers', () => {
  test('parseForeignBudgetInput ignores empty and non-positive values', () => {
    expect(parseForeignBudgetInput('')).toBeUndefined();
    expect(parseForeignBudgetInput('0')).toBeUndefined();
    expect(parseForeignBudgetInput('1500')).toBe(1500);
  });

  test('normalizeProjectForeignBudget omits currency when no foreign amount', () => {
    expect(normalizeProjectForeignBudget(undefined, 'EUR')).toEqual({});
    expect(normalizeProjectForeignBudget(0, 'EUR')).toEqual({});
  });

  test('normalizeProjectForeignBudget keeps amount and code when valid', () => {
    expect(normalizeProjectForeignBudget(100, 'eur')).toEqual({
      budgetDevise: 100,
      budgetCurrencySymbol: 'EUR'
    });
  });
});

describe('addReferentialValue budgetCurrencies', () => {
  test('normalise et ajoute un code ISO', () => {
    const result = addReferentialValue(baseSettings, 'budgetCurrencies', 'usd');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value).toBe('USD');
      expect(result.settings.budgetCurrencies).toContain('USD');
    }
  });

  test('rejette un code invalide', () => {
    const result = addReferentialValue(baseSettings, 'budgetCurrencies', 'EURO');
    expect(result.success).toBe(false);
  });
});
