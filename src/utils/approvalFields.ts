/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ApiClientError } from '../services/apiClient';

/** Longueur minimale de la note de rejet (alignée sur `RejectRequestSchema` côté API). */
export const MIN_REJECT_NOTE_LENGTH = 3;

export const APPROVAL_FIELD_LABELS: Record<string, string> = {
  name: 'Nom du projet',
  budgetTND: 'Budget (TND)',
  budgetDevise: 'Budget (devise)',
  acronym: 'Acronyme',
  description: 'Description',
  acronymMultilateral: 'Acronyme',
  programName: 'Programme',
  summary: 'Résumé',
  objective: 'Objectif',
  results: 'Résultats',
  globalNote: 'Note globale',
};

const BUDGET_FIELDS = new Set(['budgetTND', 'budgetDevise']);

/** Texte affiché dans un champ de saisie (une ligne par élément de tableau). */
export function toEditableValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  return Array.isArray(value) ? value.join('\n') : String(value);
}

/** Reconvertit une saisie texte vers le type attendu par l'API. */
export function parseEditedValue(field: string, text: string): unknown {
  if (BUDGET_FIELDS.has(field)) {
    const compact = text.replace(/\s/g, '');
    if (!/^\d+([.,]\d{1,2})?$/.test(compact)) {
      throw new Error(`${APPROVAL_FIELD_LABELS[field]} : montant invalide (ex. 15000 ou 15000,50).`);
    }
    return Number(compact.replace(',', '.'));
  }
  if (field === 'results') {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return text;
}

/** Message d'erreur incluant le détail par champ renvoyé par l'API (Zod `flatten()`). */
export function formatApprovalError(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  if (!(error instanceof ApiClientError) || !error.details || typeof error.details !== 'object') {
    return error.message;
  }
  const { formErrors, fieldErrors } = error.details as {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  };
  const messages = [
    ...(formErrors ?? []),
    ...Object.entries(fieldErrors ?? {}).map(
      ([field, errors]) => `${APPROVAL_FIELD_LABELS[field] ?? field} : ${(errors ?? []).join(', ')}`
    ),
  ];
  return messages.length > 0 ? `${error.message} — ${messages.join(' ; ')}` : error.message;
}
