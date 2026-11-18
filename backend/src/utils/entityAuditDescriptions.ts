import type { Activity, Material } from '@prisma/client';
import type { Decimal } from '@prisma/client/runtime/library';
import type { UpdateActivityInput } from '../schemas/activitySchemas';
import type { UpdateMaterialInput } from '../schemas/materialSchemas';

function formatActivityStatus(status: Activity['status']): string {
  return status === 'realisee' ? 'réalisée' : 'planifiée';
}

function sameCalendarDay(a: Date, isoDate: string): boolean {
  return a.toISOString().slice(0, 10) === new Date(isoDate).toISOString().slice(0, 10);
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
  validated: UpdateActivityInput
): boolean {
  if (validated.label !== undefined && validated.label !== existing.label) return true;
  if (validated.status !== undefined && validated.status !== existing.status) return true;
  if (validated.result !== undefined && validated.result !== existing.result) return true;
  if (
    validated.beneficiaries !== undefined &&
    JSON.stringify(validated.beneficiaries) !== JSON.stringify(existing.beneficiaries)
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
  validated: UpdateActivityInput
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
    JSON.stringify(validated.beneficiaries) !== JSON.stringify(existing.beneficiaries)
  ) {
    changes.push('bénéficiaires modifiés');
  }
  if (validated.startDate !== undefined && !sameCalendarDay(existing.startDate, validated.startDate)) {
    changes.push(
      `date de début (${existing.startDate.toISOString().slice(0, 10)} → ${new Date(validated.startDate).toISOString().slice(0, 10)})`
    );
  }
  if (validated.endDate !== undefined && !sameCalendarDay(existing.endDate, validated.endDate)) {
    changes.push(
      `date de fin (${existing.endDate.toISOString().slice(0, 10)} → ${new Date(validated.endDate).toISOString().slice(0, 10)})`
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
