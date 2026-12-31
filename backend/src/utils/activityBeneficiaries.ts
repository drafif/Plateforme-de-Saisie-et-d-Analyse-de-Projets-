import type { ActivityStatus, Prisma } from '@prisma/client';

/** Format en base : `planned` = null si le prévu est inconnu (reprise des anciennes données). */
export interface StoredBeneficiary {
  label: string;
  planned: number | null;
  actual: number | null;
}

export interface BeneficiaryInput {
  label: string;
  planned?: number | null;
  actual?: number | null;
  /** Ancien format : prévu si l'activité est planifiée, réel si elle est réalisée. */
  count?: number;
}

export function beneficiaryKey(label: string): string {
  return label.trim().toLowerCase();
}

/** Applique l'état à la saisie : aucun réel tant que l'activité est planifiée. */
export function resolveBeneficiaries(
  input: BeneficiaryInput[],
  status: ActivityStatus,
  previous: StoredBeneficiary[] = []
): StoredBeneficiary[] {
  const known = new Map(previous.map((b) => [beneficiaryKey(b.label), b]));

  return input.map((b) => {
    const label = b.label.trim();
    if (b.planned === undefined && b.actual === undefined && b.count !== undefined) {
      return status === 'realisee'
        ? { label, planned: known.get(beneficiaryKey(label))?.planned ?? null, actual: b.count }
        : { label, planned: b.count, actual: null };
    }
    return {
      label,
      planned: b.planned ?? null,
      actual: status === 'realisee' ? (b.actual ?? null) : null,
    };
  });
}

/** Lit la valeur en base, dans l'ancien ou le nouveau format. */
export function normalizeBeneficiaries(raw: unknown, status: ActivityStatus): StoredBeneficiary[] {
  if (!Array.isArray(raw)) return [];
  const entries = raw.filter(
    (b): b is BeneficiaryInput =>
      typeof b === 'object' && b !== null && typeof (b as BeneficiaryInput).label === 'string'
  );
  return resolveBeneficiaries(entries, status);
}

export function toBeneficiariesJson(beneficiaries: StoredBeneficiary[]): Prisma.InputJsonValue {
  return beneficiaries as unknown as Prisma.InputJsonValue;
}

/** Réponse API : `count` reste fourni pour les écrans qui n'affichent qu'un effectif. */
export function presentActivity<T extends { status: ActivityStatus; beneficiaries: unknown }>(
  activity: T
) {
  return {
    ...activity,
    beneficiaries: normalizeBeneficiaries(activity.beneficiaries, activity.status).map((b) => ({
      ...b,
      count: (activity.status === 'realisee' ? b.actual : b.planned) ?? 0,
    })),
  };
}

export function presentProject<
  T extends { activities: Array<{ status: ActivityStatus; beneficiaries: unknown }> },
>(project: T) {
  return { ...project, activities: project.activities.map(presentActivity) };
}
