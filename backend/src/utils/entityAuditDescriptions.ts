import type { Activity, Material } from '@prisma/client';
import type { Decimal } from '@prisma/client/runtime/library';
import type { UpdateMaterialInput } from '../schemas/materialSchemas';
import { normalizeBeneficiaries, type StoredBeneficiary } from './activityBeneficiaries';

/** Modification d'activité, bénéficiaires déjà résolus (prévu / réel). */
export interface ActivityPatch {
  label?: string;
  status?: Activity['status'];
  beneficiaries?: StoredBeneficiary[];
  result?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

function formatActivityStatus(status: Activity['status']): string {
  return status === 'realisee' ? 'réalisée' : 'planifiée';
}

function formatDay(value: Date | string | null): string {
  return value ? new Date(value).toISOString().slice(0, 10) : '—';
}

function sameCalendarDay(a: Date | null, isoDate: string | null): boolean {
  return formatDay(a) === formatDay(isoDate);
}

function beneficiariesChanged(existing: Activity, next: StoredBeneficiary[]): boolean {
  return (
    JSON.stringify(normalizeBeneficiaries(existing.beneficiaries, existing.status)) !==
    JSON.stringify(next)
  );
}

function describeBeneficiaries(existing: Activity, next: StoredBeneficiary[]): string {
  const before = new Map(
    normalizeBeneficiaries(existing.beneficiaries, existing.status).map((b) => [b.label, b])
  );
  const changes: string[] = [];
  const effectif = (n: number | null) => (n === null ? '—' : String(n));

  for (const b of next) {
    const old = before.get(b.label);
    before.delete(b.label);
    if (!old) {
      changes.push(`${b.label} ajouté (prévu ${effectif(b.planned)}, réel ${effectif(b.actual)})`);
      continue;
    }
    if (old.planned !== b.planned) {
      changes.push(`${b.label} prévu ${effectif(old.planned)} → ${effectif(b.planned)}`);
    }
    if (old.actual !== b.actual) {
      changes.push(`${b.label} réel ${effectif(old.actual)} → ${effectif(b.actual)}`);
    }
  }
  for (const label of before.keys()) changes.push(`${label} retiré`);

  return changes.length > 0 ? `bénéficiaires (${changes.join(' ; ')})` : 'bénéficiaires modifiés';
}

function decimalEquals(
  left: Decimal | null | undefined,
  right: number | undefined
): boolean {
  if (right === undefined) return true;
  if (left == null) return false;
  return Math.abs(Number(left) - right) < 0.000_001;
}

export function activityUpdateHasChanges(
  existing: Activity,
  validated: ActivityPatch
): boolean {
  if (validated.label !== undefined && validated.label !== existing.label) return true;
  if (validated.status !== undefined && validated.status !== existing.status) return true;
  if (validated.result !== undefined && validated.result !== existing.result) return true;
  if (
    validated.beneficiaries !== undefined &&
    beneficiariesChanged(existing, validated.beneficiaries)
  ) {
    return true;
  }
  if (validated.startDate !== undefined && !sameCalendarDay(existing.startDate, validated.startDate)) {
    return true;
  }
  if (validated.endDate !== undefined && !sameCalendarDay(existing.endDate, validated.endDate)) {
    return true;
  }
  return false;
}

export function describeActivityModification(
  existing: Activity,
  validated: ActivityPatch
): string {
  const changes: string[] = [];

  if (validated.label !== undefined && validated.label !== existing.label) {
    changes.push(`libellé (${existing.label} → ${validated.label})`);
  }
  if (validated.status !== undefined && validated.status !== existing.status) {
    changes.push(
      `statut (${formatActivityStatus(existing.status)} → ${formatActivityStatus(validated.status)})`
    );
  }
  if (validated.result !== undefined && validated.result !== existing.result) {
    changes.push('résultat modifié');
  }
  if (
    validated.beneficiaries !== undefined &&
    beneficiariesChanged(existing, validated.beneficiaries)
  ) {
    changes.push(describeBeneficiaries(existing, validated.beneficiaries));
  }
  if (validated.startDate !== undefined && !sameCalendarDay(existing.startDate, validated.startDate)) {
    changes.push(
      `date de début (${formatDay(existing.startDate)} → ${formatDay(validated.startDate)})`
    );
  }
  if (validated.endDate !== undefined && !sameCalendarDay(existing.endDate, validated.endDate)) {
    changes.push(
      `date de fin (${formatDay(existing.endDate)} → ${formatDay(validated.endDate)})`
    );
  }

  const detail = changes.length > 0 ? changes.join(', ') : 'contenu modifié';
  return `Section activités — « ${existing.label} » : ${detail}`;
}

export function materialUpdateHasChanges(
  existing: Material,
  validated: UpdateMaterialInput
): boolean {
  if (validated.reference !== undefined && validated.reference !== existing.reference) return true;
  if (validated.label !== undefined && validated.label !== existing.label) return true;
  if (validated.quantity !== undefined && validated.quantity !== existing.quantity) return true;
  if (validated.price !== undefined && !decimalEquals(existing.price, validated.price)) return true;
  if (validated.beneficiary !== undefined && validated.beneficiary !== existing.beneficiary) return true;
  return false;
}

export function describeMaterialModification(
  existing: Material,
  validated: UpdateMaterialInput
): string {
  const changes: string[] = [];

  if (validated.reference !== undefined && validated.reference !== existing.reference) {
    changes.push(`référence (${existing.reference} → ${validated.reference})`);
  }
  if (validated.label !== undefined && validated.label !== existing.label) {
    changes.push(`libellé (${existing.label} → ${validated.label})`);
  }
  if (validated.quantity !== undefined && validated.quantity !== existing.quantity) {
    changes.push(`quantité (${existing.quantity} → ${validated.quantity})`);
  }
  if (validated.price !== undefined && !decimalEquals(existing.price, validated.price)) {
    changes.push(`prix (${Number(existing.price)} → ${validated.price})`);
  }
  if (validated.beneficiary !== undefined && validated.beneficiary !== existing.beneficiary) {
    changes.push(`bénéficiaire (${existing.beneficiary} → ${validated.beneficiary})`);
  }

  const detail = changes.length > 0 ? changes.join(', ') : 'contenu modifié';
  return `Section matériels — « ${existing.label} » : ${detail}`;
}
