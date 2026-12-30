import type { Project } from '@prisma/client';

/** Matériels et activités : modifiables par tout utilisateur connecté, sur un projet existant. */
export function assertProjectExists(project: Project | null): asserts project is Project {
  if (!project) {
    throw new Error('Projet non trouvé');
  }
}

/** Réservé au créateur du projet ou à un admin. */
export function assertCanModifyProject(
  project: Project | null,
  userId: string,
  isAdmin: boolean
): asserts project is Project {
  if (!project) {
    throw new Error('Projet non trouvé');
  }
  if (!isAdmin && project.createdBy !== userId) {
    throw new Error('Non autorisé');
  }
}
