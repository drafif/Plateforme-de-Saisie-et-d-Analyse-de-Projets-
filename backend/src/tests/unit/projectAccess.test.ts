import type { Project } from '@prisma/client';
import { assertCanModifyProject } from '../../services/projectAccess';

const OWNER_ID = 'owner-1';

function projectOwnedBy(createdBy: string): Project {
  return { id: 'project-1', createdBy } as Project;
}

describe('assertCanModifyProject', () => {
  test('autorise le propriétaire non-admin', () => {
    const project = projectOwnedBy(OWNER_ID);

    expect(() => assertCanModifyProject(project, OWNER_ID, false)).not.toThrow();
  });

  test('autorise un admin qui n’est pas propriétaire', () => {
    const project = projectOwnedBy('someone-else');

    expect(() => assertCanModifyProject(project, OWNER_ID, true)).not.toThrow();
  });

  test('refuse un non-admin qui n’est pas propriétaire', () => {
    const project = projectOwnedBy('someone-else');

    expect(() => assertCanModifyProject(project, OWNER_ID, false)).toThrow(
      'Non autorisé'
    );
  });

  test('refuse avec « Projet non trouvé » quand le projet est null', () => {
    expect(() => assertCanModifyProject(null, OWNER_ID, false)).toThrow(
      'Projet non trouvé'
    );
  });

  test('un projet absent reste « non trouvé » même pour un admin', () => {
    expect(() => assertCanModifyProject(null, OWNER_ID, true)).toThrow(
      'Projet non trouvé'
    );
  });

  test('un createdBy vide ne contourne pas le contrôle de propriété', () => {
    const project = projectOwnedBy('');

    expect(() => assertCanModifyProject(project, OWNER_ID, false)).toThrow(
      'Non autorisé'
    );
  });
});
