/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminSettings } from './types';
import { isValidCurrencyCode, normalizeCurrencyCode } from './utils/currencyLabels';

export type ReferentialKey = Exclude<keyof AdminSettings, 'dashboardVisibility'>;

/** Clé de comparaison canonique : trim, espaces multiples → un, minuscules, sans diacritiques. */
export function toCanonicalKey(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Normalise un libellé textuel en Title Case (premier mot capitalisé, espaces réduits). */
export function normalizeReferentialLabel(s: string): string {
  const trimmed = s.trim().replace(/\s+/g, ' ');
  if (!trimmed) return trimmed;
  return trimmed
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Normalise un email : trim + toLowerCase. */
export function normalizeEmail(s: string): string {
  return s.trim().toLowerCase();
}

/**
 * Une valeur est acceptée si son référentiel est vide, si elle y figure,
 * ou si elle est inchangée par rapport au projet en cours de modification.
 */
export function isReferentialValueAccepted(
  list: string[],
  value: string,
  originalValue?: string
): boolean {
  if (list.length === 0) return true;
  const key = toCanonicalKey(value);
  if (originalValue && toCanonicalKey(originalValue) === key) return true;
  return list.some((item) => toCanonicalKey(item) === key);
}

export function missingReferentialMessage(fieldLabel: string, canManage: boolean): string {
  const action = canManage
    ? "ajoutez-la via le bouton + avant d'enregistrer."
    : "choisissez une valeur de la liste ou demandez son ajout à l'administrateur.";
  return `${fieldLabel} : valeur absente du référentiel, ${action}`;
}

export type AddReferentialResult =
  | { success: true; settings: AdminSettings; value: string; wasExisting: boolean }
  | { success: false; error: string };

/** Ajoute une valeur à un référentiel avec normalisation canonique et anti-doublon. */
export function addReferentialValue(
  settings: AdminSettings,
  key: ReferentialKey,
  rawValue: string
): AddReferentialResult {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { success: false, error: 'La valeur ne peut pas être vide.' };
  }

  if (key === 'budgetCurrencies') {
    const value = normalizeCurrencyCode(trimmed);
    if (!isValidCurrencyCode(value)) {
      return {
        success: false,
        error: 'Code devise invalide : 3 lettres majuscules (ex. EUR, USD).',
      };
    }
    const existing = settings[key].find((item) => item.toUpperCase() === value);
    if (existing) {
      return { success: true, value: existing, wasExisting: true, settings };
    }
    return {
      success: true,
      value,
      wasExisting: false,
      settings: { ...settings, [key]: [...settings[key], value] },
    };
  }

  if (key === 'multilateralEmails') {
    const value = normalizeEmail(trimmed);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return { success: false, error: 'Adresse email invalide.' };
    }
    const existing = settings[key].find((item) => item.toLowerCase() === value);
    if (existing) {
      return { success: true, value: existing, wasExisting: true, settings };
    }
    return {
      success: true,
      value,
      wasExisting: false,
      settings: { ...settings, [key]: [...settings[key], value] },
    };
  }

  const canonicalNew = toCanonicalKey(trimmed);
  const existing = settings[key].find((item) => toCanonicalKey(item) === canonicalNew);
  if (existing) {
    return { success: true, value: existing, wasExisting: true, settings };
  }

  const value = normalizeReferentialLabel(trimmed);
  return {
    success: true,
    value,
    wasExisting: false,
    settings: { ...settings, [key]: [...settings[key], value] },
  };
}
