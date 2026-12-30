/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ApiClientError } from '../services/apiClient';
import type { ApprovalStatus, Project, ProjectApprovalRequest } from '../types';

/** Longueur minimale de la note de rejet (alignée sur `RejectRequestSchema` côté API). */
export const MIN_REJECT_NOTE_LENGTH = 3;

export const APPROVAL_FIELD_LABELS: Record<string, string> = {
  name: 'Nom du projet',
  budgetTND: 'Budget (TND)',
  budgetDevise: 'Budget (devise)',
  budgetCurrencySymbol: 'Devise',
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

/** Champs d'une création que l'admin peut corriger et l'utilisateur re-soumettre. */
export function getEditableCreateFields(projectType: unknown): string[] {
  return projectType === 'bilateral'
    ? ['name', 'acronym', 'budgetTND', 'budgetDevise', 'description']
    : ['name', 'acronym', 'programName', 'budgetTND', 'budgetDevise', 'summary', 'objective'];
}

/** Une chaîne ou une liste vide équivaut à une valeur absente. */
function comparable(value: unknown): string {
  const empty = value === '' || (Array.isArray(value) && value.length === 0);
  return JSON.stringify(empty ? null : (value ?? null));
}

/** Champs réellement modifiés par une demande UPDATE (les anciennes demandes listent aussi les inchangés). */
export function getChangedFields(
  payload: Record<string, unknown>
): Array<{ field: string; before: unknown; after: unknown }> {
  const previous = (payload.previousValues ?? {}) as Record<string, unknown>;
  const proposed = (payload.proposedValues ?? {}) as Record<string, unknown>;
  return Object.keys(proposed)
    .filter((field) => comparable(previous[field]) !== comparable(proposed[field]))
    .map((field) => ({ field, before: previous[field], after: proposed[field] }));
}

/** Champs soumis à validation admin (alignés sur `SENSITIVE_FIELDS` côté API). */
const SENSITIVE_FIELDS: Record<Project['type'], string[]> = {
  bilateral: ['name', 'acronym', 'budgetTND', 'budgetDevise', 'description'],
  multilateral: ['name', 'acronym', 'programName', 'budgetTND', 'budgetDevise', 'summary', 'objective', 'results'],
};

/** Champs d'un projet en cours de modification qui partiront en validation à l'enregistrement. */
export function getFieldsPendingApproval(original: Project, current: Record<string, unknown>): string[] {
  const isChanged = (field: string) =>
    comparable((original as unknown as Record<string, unknown>)[field]) !== comparable(current[field]);
  const fields = SENSITIVE_FIELDS[original.type].filter(isChanged);
  // La devise n'attend la validation que si son montant change aussi
  if (fields.includes('budgetDevise') && isChanged('budgetCurrencySymbol')) fields.push('budgetCurrencySymbol');
  return fields;
}

export function formatApprovalValue(value: unknown): string {
  if (typeof value === 'number') return value.toLocaleString('fr-FR');
  return toEditableValue(value) || '—';
}

export function formatApprovalDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export interface DiffPart {
  type: 'same' | 'removed' | 'added';
  text: string;
}

/** Au-delà, la comparaison mot à mot est remplacée par un remplacement complet. */
const MAX_DIFF_CELLS = 1_000_000;

/** Différence mot à mot entre deux valeurs (nombres et valeurs absentes : remplacement complet). */
export function diffApprovalValues(before: unknown, after: unknown): DiffPart[] {
  const left = formatApprovalValue(before);
  const right = formatApprovalValue(after);
  if (left === right) return [{ type: 'same', text: left }];

  const a = left.split(/(\s+)/).filter(Boolean);
  const b = right.split(/(\s+)/).filter(Boolean);
  const isText = (v: unknown) => typeof v === 'string' || Array.isArray(v);
  if (!isText(before) || !isText(after) || left === '—' || right === '—' || a.length * b.length > MAX_DIFF_CELLS) {
    return [{ type: 'removed', text: left }, { type: 'added', text: right }];
  }

  // Plus longue sous-suite commune, calculée depuis la fin
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (type: DiffPart['type'], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += text;
    else parts.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      push('same', a[i++]);
      j++;
    } else if (j >= b.length || (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1])) {
      push('removed', a[i++]);
    } else {
      push('added', b[j++]);
    }
  }
  return parts;
}

/** Décisions rendues que le demandeur n'a pas encore consultées. */
export function getUnseenDecisions(requests: ProjectApprovalRequest[]): ProjectApprovalRequest[] {
  return requests.filter((r) => r.status !== 'PENDING' && !r.requesterSeenAt);
}

/** Onglet d'ouverture de « Mes demandes » : celui de la décision non vue la plus récente, sinon « En attente ». */
export function getInitialRequestTab(requests: ProjectApprovalRequest[]): ApprovalStatus {
  const [latest] = getUnseenDecisions(requests).sort((a, b) =>
    (b.reviewedAt ?? b.updatedAt).localeCompare(a.reviewedAt ?? a.updatedAt)
  );
  return latest?.status ?? 'PENDING';
}

/** Texte affiché dans un champ de saisie (une ligne par élément de tableau). */
export function toEditableValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  return Array.isArray(value) ? value.join('\n') : String(value);
}

/** Convertit les seules saisies qui diffèrent de la valeur d'origine. */
export function parseEditedFields(
  edited: Record<string, string>,
  originals: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const field of Object.keys(edited)) {
    if (edited[field] !== toEditableValue(originals[field])) {
      result[field] = parseEditedValue(field, edited[field]);
    }
  }
  return result;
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
  if (field === 'budgetCurrencySymbol') return text.trim().toUpperCase();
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
