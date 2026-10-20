import type { Activity, Material, Project } from '@prisma/client';
import type { Decimal } from '@prisma/client/runtime/library';

export type ProjectWithRelations = Project & {
  activities: Activity[];
  materials: Material[];
};

export const NO_PROJECT_FIELD_CHANGES_MESSAGE =
  'Modification enregistrée (aucun changement détecté sur les champs principaux).';

function formatNumber(value: number | null | undefined): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '—';
  return value.toLocaleString('fr-TN');
}

function decimalToNumber(value: Decimal | null | undefined): number | null {
  if (value == null) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function formatDate(value: Date | null | undefined): string {
  if (!value) return '—';
  return value.toISOString().slice(0, 10);
}

function formatArray(value: unknown): string {
  if (!Array.isArray(value) || value.length === 0) return '—';
  return value.map(String).join(', ');
}

function compareScalar(
  label: string,
  before: unknown,
  after: unknown,
  formatter?: (v: unknown) => string
): string | null {
  const fmt =
    formatter ??
    ((v: unknown) => (v === undefined || v === null || v === '' ? '—' : String(v)));
  const b = fmt(before);
  const a = fmt(after);
  if (b === a) return null;
  return `${label} (${b} → ${a})`;
}

function countActivityChanges(before: Activity[], after: Activity[]): string[] {
  const changes: string[] = [];
  const beforeIds = new Set(before.map((a) => a.id));
  const afterIds = new Set(after.map((a) => a.id));

  const added = after.filter((a) => !beforeIds.has(a.id)).length;
  const removed = before.filter((a) => !afterIds.has(a.id)).length;
  const modified = after.filter((a) => {
    if (!beforeIds.has(a.id)) return false;
    const prev = before.find((p) => p.id === a.id);
    return prev && JSON.stringify(prev) !== JSON.stringify(a);
  }).length;

  if (added > 0) {
    changes.push(`${added} activité${added > 1 ? 's' : ''} ajoutée${added > 1 ? 's' : ''}`);
  }
  if (removed > 0) {
    changes.push(`${removed} activité${removed > 1 ? 's' : ''} supprimée${removed > 1 ? 's' : ''}`);
  }
  if (modified > 0) {
    changes.push(`${modified} activité${modified > 1 ? 's' : ''} modifiée${modified > 1 ? 's' : ''}`);
  }

  return changes;
}

function countMaterialChanges(before: Material[], after: Material[]): string[] {
  const changes: string[] = [];
  const beforeIds = new Set(before.map((m) => m.id));
  const afterIds = new Set(after.map((m) => m.id));

  const added = after.filter((m) => !beforeIds.has(m.id)).length;
  const removed = before.filter((m) => !afterIds.has(m.id)).length;
  const modified = after.filter((m) => {
    if (!beforeIds.has(m.id)) return false;
    const prev = before.find((p) => p.id === m.id);
    return prev && JSON.stringify(prev) !== JSON.stringify(m);
  }).length;

  if (added > 0) {
    changes.push(`${added} matériel${added > 1 ? 's' : ''} ajouté${added > 1 ? 's' : ''}`);
  }
  if (removed > 0) {
    changes.push(`${removed} matériel${removed > 1 ? 's' : ''} supprimé${removed > 1 ? 's' : ''}`);
  }
  if (modified > 0) {
    changes.push(`${modified} matériel${modified > 1 ? 's' : ''} modifié${modified > 1 ? 's' : ''}`);
  }

  return changes;
}

/**
 * Compare deux versions d'un projet (aligné sur describeProjectChanges du frontend).
 */
export function describeProjectChanges(
  before: ProjectWithRelations,
  after: ProjectWithRelations
): string {
  const changes: string[] = [];

  changes.push(
    ...[
      compareScalar('nom', before.name, after.name),
      compareScalar('date de début', before.startDate, after.startDate, (v) =>
        formatDate(v as Date)
      ),
      compareScalar('date de fin', before.endDate, after.endDate, (v) => formatDate(v as Date)),
      compareScalar('budget TND', before.budgetTND, after.budgetTND, (v) => {
        const n = decimalToNumber(v as Decimal | null);
        return n == null ? '—' : `${formatNumber(n)} TND`;
      }),
      compareScalar('budget devise', before.budgetDevise, after.budgetDevise, (v) => {
        const n = decimalToNumber(v as Decimal | null);
        return n == null ? '—' : formatNumber(n);
      }),
    ].filter((c): c is string => c !== null)
  );

  if (before.type === 'bilateral' && after.type === 'bilateral') {
    changes.push(
      ...[
        compareScalar('type de projet', before.projectTypeBilateral, after.projectTypeBilateral),
        compareScalar('acronyme', before.acronym, after.acronym),
        compareScalar('description', before.description, after.description),
        compareScalar('continent', before.continent, after.continent),
        compareScalar('pays', before.country, after.country),
        compareScalar('partenaire tunisien', before.tunisianPartner, after.tunisianPartner),
        compareScalar('partenaire étranger', before.foreignPartner, after.foreignPartner),
        compareScalar('domaines', before.domainsBilateral, after.domainsBilateral, (v) =>
          formatArray(v)
        ),
      ].filter((c): c is string => c !== null)
    );
  }

  if (before.type === 'multilateral' && after.type === 'multilateral') {
    changes.push(
      ...[
        compareScalar(
          'type de projet',
          before.projectTypeMultilateral,
          after.projectTypeMultilateral
        ),
        compareScalar('programme', before.programName, after.programName),
        compareScalar('localisation', before.localizationType, after.localizationType),
        compareScalar('gouvernorat', before.governorate, after.governorate),
        compareScalar(
          'partenaire de mise en œuvre',
          before.implementationPartner,
          after.implementationPartner
        ),
        compareScalar('partenaire financier', before.financialPartner, after.financialPartner),
        compareScalar('chef de projet', before.projectManager, after.projectManager),
        compareScalar(
          'taux de réalisation',
          before.completionPercentage,
          after.completionPercentage,
          (v) => (typeof v === 'number' ? `${v}%` : '—')
        ),
        compareScalar('groupes cibles', before.targetGroups, after.targetGroups, (v) =>
          formatArray(v)
        ),
        compareScalar('résumé', before.summary, after.summary),
        compareScalar('objectif', before.objective, after.objective),
      ].filter((c): c is string => c !== null)
    );

    if (JSON.stringify(before.results) !== JSON.stringify(after.results)) {
      changes.push('résultats attendus modifiés');
    }
  }

  changes.push(...countActivityChanges(before.activities, after.activities));
  changes.push(...countMaterialChanges(before.materials ?? [], after.materials ?? []));

  if (changes.length === 0) {
    return NO_PROJECT_FIELD_CHANGES_MESSAGE;
  }

  return changes.join(', ');
}
