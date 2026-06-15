/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminSettings } from './types';

export type ReferentialKey = keyof AdminSettings;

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
  const exists = settings[key].some(
    (item) => item.toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) {
    return { success: false, error: 'Cette valeur existe déjà dans la liste.' };
  }
  return {
    success: true,
    value: trimmed,
    settings: {
      ...settings,
      [key]: [...settings[key], trimmed]
    }
  };
}
