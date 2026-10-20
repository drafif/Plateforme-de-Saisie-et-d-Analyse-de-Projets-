/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AuditActionType,
  AuditLogEntry,
  Project,
  ProjectBilateral,
  ProjectMultilateral,
  User
} from './types';

export const AUDIT_LOGS_STORAGE_KEY = 'p_audit_logs';

export function formatUserDisplayName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function getProjectLabel(project: Project): string {
  if (project.type === 'bilateral') {
    return (project as ProjectBilateral).acronym || project.name || project.id;
  }
  return project.name || project.acronym || project.id;
}

export function loadAuditLogs(): AuditLogEntry[] {
  try {
    const stored = localStorage.getItem(AUDIT_LOGS_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAuditLogs(logs: AuditLogEntry[]): void {
  localStorage.setItem(AUDIT_LOGS_STORAGE_KEY, JSON.stringify(logs));
}

export function appendAuditLog(logs: AuditLogEntry[], entry: AuditLogEntry): AuditLogEntry[] {
  const updated = [entry, ...logs];
  saveAuditLogs(updated);
  return updated;
}

export function createAuditEntry(
  partial: Omit<AuditLogEntry, 'id' | 'timestamp'>,
  user: User
): AuditLogEntry {
  return {
    ...partial,
    id: Math.random().toString(36).substring(2, 15) + Date.now().toString(36),
    timestamp: new Date().toISOString(),
    userId: user.id,
    userDisplayName: formatUserDisplayName(user)
  };
}

export function getProjectAuditLogs(logs: AuditLogEntry[], projectId: string): AuditLogEntry[] {
  return logs
    .filter((log) => log.projectId === projectId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function getAllAuditLogs(logs: AuditLogEntry[]): AuditLogEntry[] {
  return [...logs].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

function formatNumber(value: number | undefined): string {
  if (value === undefined || value === null) return '—';
  return value.toLocaleString('fr-TN');
}

function formatArray(value: string[] | undefined): string {
  if (!value || value.length === 0) return '—';
  return value.join(', ');
}

function compareScalar(
  label: string,
  before: unknown,
  after: unknown,
  formatter?: (v: unknown) => string
): string | null {
  const fmt = formatter ?? ((v: unknown) => (v === undefined || v === null || v === '' ? '—' : String(v)));
  const b = fmt(before);
  const a = fmt(after);
  if (b === a) return null;
  return `${label} (${b} → ${a})`;
}

function countActivityChanges(before: Project, after: Project): string[] {
  const changes: string[] = [];
  const beforeIds = new Set(before.activities.map((a) => a.id));
  const afterIds = new Set(after.activities.map((a) => a.id));

  const added = after.activities.filter((a) => !beforeIds.has(a.id)).length;
  const removed = before.activities.filter((a) => !afterIds.has(a.id)).length;
  const modified = after.activities.filter((a) => {
    if (!beforeIds.has(a.id)) return false;
    const prev = before.activities.find((p) => p.id === a.id);
    return prev && JSON.stringify(prev) !== JSON.stringify(a);
  }).length;

  if (added > 0) changes.push(`${added} activité${added > 1 ? 's' : ''} ajoutée${added > 1 ? 's' : ''}`);
  if (removed > 0) changes.push(`${removed} activité${removed > 1 ? 's' : ''} supprimée${removed > 1 ? 's' : ''}`);
  if (modified > 0) changes.push(`${modified} activité${modified > 1 ? 's' : ''} modifiée${modified > 1 ? 's' : ''}`);

  return changes;
}

function countMaterialChanges(before: Project, after: Project): string[] {
  const changes: string[] = [];
  const beforeMats = before.materials || [];
  const afterMats = after.materials || [];
  const beforeIds = new Set(beforeMats.map((m) => m.id));
  const afterIds = new Set(afterMats.map((m) => m.id));

  const added = afterMats.filter((m) => !beforeIds.has(m.id)).length;
  const removed = beforeMats.filter((m) => !afterIds.has(m.id)).length;
  const modified = afterMats.filter((m) => {
    if (!beforeIds.has(m.id)) return false;
    const prev = beforeMats.find((p) => p.id === m.id);
    return prev && JSON.stringify(prev) !== JSON.stringify(m);
  }).length;

  if (added > 0) changes.push(`${added} matériel${added > 1 ? 's' : ''} ajouté${added > 1 ? 's' : ''}`);
  if (removed > 0) changes.push(`${removed} matériel${removed > 1 ? 's' : ''} supprimé${removed > 1 ? 's' : ''}`);
  if (modified > 0) changes.push(`${modified} matériel${modified > 1 ? 's' : ''} modifié${modified > 1 ? 's' : ''}`);

  return changes;
}

export function describeProjectChanges(before: Project, after: Project): string {
  const changes: string[] = [];

  changes.push(
    ...[
      compareScalar('nom', before.name, after.name),
      compareScalar('type de projet', before.projectType, after.projectType),
      compareScalar('date de début', before.startDate, after.startDate),
      compareScalar('date de fin', before.endDate, after.endDate),
      compareScalar('budget TND', before.budgetTND, after.budgetTND, (v) =>
        typeof v === 'number' ? `${formatNumber(v)} TND` : '—'
      ),
      compareScalar('budget devise', before.budgetDevise, after.budgetDevise, (v) =>
        typeof v === 'number' ? formatNumber(v) : '—'
      )
    ].filter((c): c is string => c !== null)
  );

  if (before.type === 'bilateral' && after.type === 'bilateral') {
    const bBefore = before as ProjectBilateral;
    const bAfter = after as ProjectBilateral;
    changes.push(
      ...[
        compareScalar('acronyme', bBefore.acronym, bAfter.acronym),
        compareScalar('description', bBefore.description, bAfter.description),
        compareScalar('continent', bBefore.continent, bAfter.continent),
        compareScalar('pays', bBefore.country, bAfter.country),
        compareScalar('partenaire tunisien', bBefore.tunisianPartner, bAfter.tunisianPartner),
        compareScalar('partenaire étranger', bBefore.foreignPartner, bAfter.foreignPartner),
        compareScalar('domaines', bBefore.domains, bAfter.domains, (v) =>
          formatArray(v as string[])
        )
      ].filter((c): c is string => c !== null)
    );
  }

  if (before.type === 'multilateral' && after.type === 'multilateral') {
    const mBefore = before as ProjectMultilateral;
    const mAfter = after as ProjectMultilateral;
    changes.push(
      ...[
        compareScalar('programme', mBefore.programName, mAfter.programName),
        compareScalar('localisation', mBefore.localizationType, mAfter.localizationType),
        compareScalar('gouvernorat', mBefore.governorate, mAfter.governorate),
        compareScalar('partenaire de mise en œuvre', mBefore.implementationPartner, mAfter.implementationPartner),
        compareScalar('partenaire financier', mBefore.financialPartner, mAfter.financialPartner),
        compareScalar('chef de projet', mBefore.projectManager, mAfter.projectManager),
        compareScalar('taux de réalisation', mBefore.completionPercentage, mAfter.completionPercentage, (v) =>
          typeof v === 'number' ? `${v}%` : '—'
        ),
        compareScalar('groupes cibles', mBefore.targetGroups, mAfter.targetGroups, (v) =>
          formatArray(v as string[])
        ),
        compareScalar('résumé', mBefore.summary, mAfter.summary),
        compareScalar('objectif', mBefore.objective, mAfter.objective)
      ].filter((c): c is string => c !== null)
    );

    if (JSON.stringify(mBefore.results) !== JSON.stringify(mAfter.results)) {
      changes.push('résultats attendus modifiés');
    }
  }

  changes.push(...countActivityChanges(before, after));
  changes.push(...countMaterialChanges(before, after));

  if (changes.length === 0) {
    return 'Modification enregistrée (aucun changement détecté sur les champs principaux).';
  }

  return changes.join(', ');
}

export function buildCreationDescription(project: Project): string {
  const label = getProjectLabel(project);
  const typeLabel = project.type === 'bilateral' ? 'bilatéral' : 'multilatéral';
  return `Création du projet ${typeLabel} « ${label} ».`;
}

export function buildModificationDescription(before: Project, after: Project): string {
  const label = getProjectLabel(after);
  const detail = describeProjectChanges(before, after);
  return `Modification du projet « ${label} » : ${detail}`;
}

export function buildDeletionDescription(project: Project): string {
  const label = getProjectLabel(project);
  return `Suppression définitive du projet « ${label} ».`;
}

export function buildProjectPdfExportDescription(project: Project): string {
  const label = getProjectLabel(project);
  return `Export PDF de la fiche projet « ${label} ».`;
}

export function buildCsvExportDescription(project: Project, totalCount: number): string {
  const label = getProjectLabel(project);
  return `Export CSV (rapport filtré) incluant le projet « ${label} » — ${totalCount} projet(s) au total.`;
}

export function buildMaterialsPdfExportDescription(periodDisplay: string): string {
  return `Export PDF du rapport matériels (période : ${periodDisplay}).`;
}

export function buildListingPdfExportDescription(periodDisplay: string, projectCount: number): string {
  return `Export PDF rapide de la base interactive (${projectCount} projet(s), période : ${periodDisplay}).`;
}

export function getAuditActionLabel(actionType: AuditActionType): string {
  switch (actionType) {
    case 'creation':
      return 'Création';
    case 'modification':
      return 'Modification';
    case 'suppression':
      return 'Suppression';
    case 'exportation':
      return 'Exportation';
    default:
      return actionType;
  }
}

export function formatAuditTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}
