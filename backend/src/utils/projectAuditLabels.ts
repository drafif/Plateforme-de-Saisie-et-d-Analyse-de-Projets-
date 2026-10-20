import type { Project } from '@prisma/client';

/** Aligné sur getProjectLabel du frontend (src/auditLog.ts). */
export function getProjectLabel(project: Project): string {
  if (project.type === 'bilateral') {
    return project.acronym || project.name || project.id;
  }
  return project.name || project.acronymMultilateral || project.id;
}

export function buildProjectPdfExportDescription(project: Project): string {
  const label = getProjectLabel(project);
  return `Export PDF de la fiche projet « ${label} ».`;
}

export function buildModificationAuditDescription(
  before: Project,
  after: Project,
  changeDetail: string
): string {
  const label = getProjectLabel(after);
  return `Modification du projet « ${label} » : ${changeDetail}`;
}
