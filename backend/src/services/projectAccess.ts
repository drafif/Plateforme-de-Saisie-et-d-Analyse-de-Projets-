import type { Project } from '@prisma/client';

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
