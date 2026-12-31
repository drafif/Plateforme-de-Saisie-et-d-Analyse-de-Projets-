/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ActivityBeneficiary, ActivityStatus } from '../types';

export interface BeneficiaryRow extends ActivityBeneficiary {
  status: ActivityStatus;
}

/** Cumul sur plusieurs activités : réalisées uniquement, sans écart (il n'a de sens que par activité). */
export interface BeneficiaryTotals {
  actual: number;
  /** Prévus connus ; null si aucun ne l'est. */
  planned: number | null;
  /** Réels dont le prévu est inconnu (activités antérieures au suivi prévu / réel). */
  actualWithoutPlan: number;
}

const sumKnown = (values: Array<number | null>): number | null => {
  const known = values.filter((v): v is number => v !== null);
  return known.length > 0 ? known.reduce((total, v) => total + v, 0) : null;
};

export function getBeneficiaryGap({ planned, actual }: ActivityBeneficiary): number | null {
  return planned === null || actual === null ? null : actual - planned;
}

/** Totaux d'une activité ; l'écart ignore les types dont le prévu ou le réel est inconnu. */
export function getActivityTotals(beneficiaries: ActivityBeneficiary[]) {
  return {
    planned: sumKnown(beneficiaries.map((b) => b.planned)),
    actual: sumKnown(beneficiaries.map((b) => b.actual)),
    gap: sumKnown(beneficiaries.map(getBeneficiaryGap))
  };
}

export function computeBeneficiaryTotals(rows: BeneficiaryRow[]): BeneficiaryTotals {
  const done = rows.filter((row) => row.status === 'réalisée');
  return {
    actual: sumKnown(done.map((row) => row.actual)) ?? 0,
    planned: sumKnown(done.map((row) => row.planned)),
    actualWithoutPlan:
      sumKnown(done.filter((row) => row.planned === null).map((row) => row.actual)) ?? 0
  };
}

export function toBeneficiaryRows(
  activities: Array<{ status: ActivityStatus; beneficiaries: ActivityBeneficiary[] }>
): BeneficiaryRow[] {
  return activities.flatMap(({ status, beneficiaries }) =>
    beneficiaries.map((b) => ({ ...b, status }))
  );
}

export function formatHeadcount(value: number | null): string {
  return value === null ? '—' : value.toLocaleString('fr-TN');
}

export function formatGap(value: number | null): string {
  if (value === null) return '—';
  return `${value > 0 ? '+' : ''}${value.toLocaleString('fr-TN')}`;
}

export function formatBeneficiaryLine(b: ActivityBeneficiary, status: ActivityStatus): string {
  const planned = `prévu ${formatHeadcount(b.planned)}`;
  return status === 'planifiée'
    ? `${b.label} (${planned})`
    : `${b.label} (${planned}, réel ${formatHeadcount(b.actual)}, écart ${formatGap(getBeneficiaryGap(b))})`;
}

export function formatActivityPeriod(act: { startDate: string; endDate: string }): string {
  if (!act.startDate && !act.endDate) return 'Non renseignée';
  return `${act.startDate || '—'} à ${act.endDate || '—'}`;
}
