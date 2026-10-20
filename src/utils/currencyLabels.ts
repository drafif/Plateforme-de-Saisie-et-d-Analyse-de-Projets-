/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const CURRENCY_LABELS: Record<string, string> = {
  EUR: 'Euro (EUR)',
  USD: 'Dollar américain (USD)',
  GBP: 'Livre sterling (GBP)',
  CHF: 'Franc suisse (CHF)',
  JPY: 'Yen (JPY)',
  CAD: 'Dollar canadien (CAD)',
  TND: 'Dinar tunisien (TND)',
};

export function getCurrencySelectLabel(code: string): string {
  return CURRENCY_LABELS[code] ?? code;
}

export const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

export function normalizeCurrencyCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidCurrencyCode(code: string): boolean {
  return CURRENCY_CODE_PATTERN.test(code);
}

export const CURRENCY_SELECT_PLACEHOLDER_VALUE = '';

export const CURRENCY_SELECT_PLACEHOLDER_LABEL = 'Choisir une devise';

/** Montant devise saisi et strictement positif (sinon pas de devise associée). */
export function parseForeignBudgetInput(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = parseFloat(trimmed);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

export function normalizeProjectForeignBudget(
  budgetDevise?: number,
  budgetCurrencySymbol?: string
): { budgetDevise?: number; budgetCurrencySymbol?: string } {
  if (budgetDevise == null || budgetDevise <= 0) {
    return {};
  }
  const code = normalizeCurrencyCode(budgetCurrencySymbol || '');
  if (!isValidCurrencyCode(code)) {
    return { budgetDevise };
  }
  return { budgetDevise, budgetCurrencySymbol: code };
}
