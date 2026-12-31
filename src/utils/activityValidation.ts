/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE, isActivityWithinProjectPeriod } from '../data';
import type { ActivityBilateral } from '../types';

/** Activité en cours de saisie ; `id` présent si elle est déjà enregistrée. */
export type ActivityDraft = Omit<ActivityBilateral, 'id'> & { id?: string };

export type ActivityFieldErrors = Partial<
  Record<'label' | 'startDate' | 'endDate' | 'result' | 'beneficiaries', string>
>;

export function createActivityDraft(index: number): ActivityDraft {
  return {
    index,
    label: '',
    status: 'planifiée',
    beneficiaries: [],
    result: '',
    startDate: '',
    endDate: ''
  };
}

/** Jour courant en Tunisie, comme côté API (`AAAA-MM-JJ`). */
export function todayInTunis(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Tunis',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

/** Mêmes règles que `backend/src/utils/activityRules.ts`. */
export function getActivityFieldErrors(
  act: ActivityDraft,
  project: { startDate: string; endDate: string }
): ActivityFieldErrors {
  const errors: ActivityFieldErrors = {};
  const done = act.status === 'réalisée';

  if (!act.label.trim()) errors.label = 'Le libellé est obligatoire.';

  if (done) {
    if (!act.startDate) errors.startDate = 'Obligatoire pour une activité réalisée.';
    if (!act.endDate) errors.endDate = 'Obligatoire pour une activité réalisée.';
    else if (act.endDate > todayInTunis()) {
      errors.endDate = 'Une activité réalisée ne peut pas finir dans le futur.';
    }
    if (!act.result.trim()) errors.result = 'Obligatoire pour une activité réalisée.';
    if (act.beneficiaries.some((b) => b.actual === null)) {
      errors.beneficiaries = "Saisissez l'effectif réel de chaque type (0 accepté).";
    }
  } else if (act.beneficiaries.some((b) => !b.planned)) {
    errors.beneficiaries = 'Saisissez un effectif prévu positif pour chaque type.';
  }

  if (act.startDate && act.endDate && act.endDate < act.startDate) {
    errors.endDate = 'La date de fin ne peut pas précéder la date de début.';
  }
  for (const field of ['startDate', 'endDate'] as const) {
    if (!isActivityWithinProjectPeriod(act[field], '', project.startDate, project.endDate)) {
      errors[field] = ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE;
    }
  }
  return errors;
}

/** Message de synthèse pour l'en-tête du formulaire ; null si toutes les activités sont valides. */
export function summarizeActivityErrors(
  activities: ActivityDraft[],
  project: { startDate: string; endDate: string }
): string | null {
  const invalid = activities
    .filter((act) => Object.keys(getActivityFieldErrors(act, project)).length > 0)
    .map((act) => act.index);
  if (invalid.length === 0) return null;
  return `Activité${invalid.length > 1 ? 's' : ''} à corriger : n° ${invalid.join(', ')}. Le détail est affiché sous chaque champ.`;
}
