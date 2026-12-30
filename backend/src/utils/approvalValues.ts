import type { Prisma } from '@prisma/client';

/** Champs soumis à validation admin, désignés par leur nom API. */
const SENSITIVE_FIELDS = {
  bilateral: ['name', 'budgetTND', 'budgetDevise', 'acronym', 'description'],
  multilateral: ['name', 'budgetTND', 'budgetDevise', 'acronym', 'programName', 'summary', 'objective', 'results'],
} as const;

const FIELD_LABELS: Record<string, string> = {
  name: 'nom',
  budgetTND: 'budget TND',
  budgetDevise: 'budget devise',
  budgetCurrencySymbol: 'devise',
  acronym: 'acronyme',
  description: 'description',
  programName: 'programme',
  summary: 'résumé',
  objective: 'objectif',
  results: 'résultats',
};

type Values = Record<string, unknown>;
export type AdminChanges = Record<string, { requested: unknown; final: unknown }>;

/** Valeur en base d'un champ, désigné par son nom API (Decimal → number). */
function getExistingValue(existing: { type: string }, field: string): unknown {
  const column = field === 'acronym' && existing.type === 'multilateral' ? 'acronymMultilateral' : field;
  const value = (existing as Values)[column] ?? null;
  const isBudget = field === 'budgetTND' || field === 'budgetDevise';
  return isBudget && value !== null ? Number(value) : value;
}

/** Une chaîne ou une liste vide équivaut à une valeur absente. */
function isSameValue(a: unknown, b: unknown): boolean {
  const comparable = (v: unknown) =>
    JSON.stringify(v === '' || (Array.isArray(v) && v.length === 0) ? null : (v ?? null));
  return comparable(a) === comparable(b);
}

/** Valeurs actuelles et proposées des seuls champs sensibles réellement modifiés. */
export function extractSensitiveChanges(
  existing: { type: string },
  incoming: Values
): { previousValues: Values; proposedValues: Values } {
  const previousValues: Values = {};
  const proposedValues: Values = {};
  const collect = (field: string) => {
    const current = getExistingValue(existing, field);
    if (!(field in incoming) || isSameValue(incoming[field], current)) return;
    previousValues[field] = current;
    proposedValues[field] = incoming[field] ?? null;
  };

  SENSITIVE_FIELDS[existing.type === 'bilateral' ? 'bilateral' : 'multilateral'].forEach(collect);
  // La devise suit le montant : elle ne doit pas être appliquée avant lui
  if ('budgetDevise' in proposedValues) collect('budgetCurrencySymbol');

  return { previousValues, proposedValues };
}

/** Retire les champs identiques à leur valeur d'origine (demandes antérieures à ce filtrage). */
export function keepChangedValues(proposed: Values, previous: Values): Values {
  return Object.fromEntries(
    Object.entries(proposed).filter(
      ([field, value]) => !(field in previous) || !isSameValue(value, previous[field])
    )
  );
}

/** Corrections apportées par l'admin par rapport aux valeurs demandées. */
export function computeAdminChanges(requested: Values, overrides: Values): AdminChanges {
  const changes: AdminChanges = {};
  for (const [field, final] of Object.entries(overrides)) {
    if (!(field in FIELD_LABELS)) throw new Error(`Le champ "${field}" ne peut pas être corrigé par l'admin`);
    if (!isSameValue(final, requested[field])) {
      changes[field] = { requested: requested[field] ?? null, final: final ?? null };
    }
  }
  return changes;
}

export function describeAdminChanges(changes: AdminChanges): string {
  const format = (v: unknown) => (Array.isArray(v) ? v.join(' ; ') : String(v ?? '')) || '—';
  return Object.entries(changes)
    .map(([field, { requested, final }]) => `${FIELD_LABELS[field]} (${format(requested)} → ${format(final)})`)
    .join(', ');
}

/** Clôt les demandes en attente d'un projet supprimé : elles ne sont plus applicables. */
export async function closePendingRequests(
  tx: Prisma.TransactionClient,
  projectId: string,
  reviewerId: string,
  exceptRequestId?: string
): Promise<void> {
  await tx.projectApprovalRequest.updateMany({
    where: { projectId, status: 'PENDING', ...(exceptRequestId ? { id: { not: exceptRequestId } } : {}) },
    data: {
      status: 'REJECTED',
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      requesterSeenAt: null,
      reviewNotes: { globalNote: 'Projet supprimé : la demande n’est plus applicable.', fieldNotes: {} },
    },
  });
}
