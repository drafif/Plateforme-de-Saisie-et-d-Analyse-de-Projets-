/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminSettings } from './types';
import { isValidCurrencyCode, normalizeCurrencyCode } from './utils/currencyLabels';

export type ReferentialKey = Exclude<keyof AdminSettings, 'dashboardVisibility'>;

export type AddReferentialResult =
  | { success: true; settings: AdminSettings; value: string }
  | { success: false; error: string };

/** Ajoute une valeur à un référentiel avec les mêmes règles que le module d'administration. */
export function addReferentialValue(
  settings: AdminSettings,
  key: ReferentialKey,
  rawValue: string
): AddReferentialResult {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { success: false, error: 'La valeur ne peut pas être vide.' };
  }

  let value = trimmed;
  if (key === 'budgetCurrencies') {
    value = normalizeCurrencyCode(trimmed);
    if (!isValidCurrencyCode(value)) {
      return {
        success: false,
        error: 'Code devise invalide : 3 lettres majuscules (ex. EUR, USD).',
      };
    }
  }

  const exists = settings[key].some((item) => {
    if (key === 'budgetCurrencies') {
      return item.toUpperCase() === value;
    }
    return item.toLowerCase() === value.toLowerCase();
  });
  if (exists) {
    return { success: false, error: 'Cette valeur existe déjà dans la liste.' };
  }
  return {
    success: true,
    value,
    settings: {
      ...settings,
      [key]: [...settings[key], value],
    },
  };
}
