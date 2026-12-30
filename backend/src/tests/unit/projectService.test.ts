import { ProjectService } from '../../services/projectService';

const tx = {
  project: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  projectApprovalRequest: { updateMany: jest.fn() },
};

const prismaProject = {
  findMany: jest.fn(),
  findUnique: jest.fn(),
};

const logAction = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    project: {
      findMany: (...a: unknown[]) => prismaProject.findMany(...a),
      findUnique: (...a: unknown[]) => prismaProject.findUnique(...a),
    },
    $transaction: (fn: (client: unknown) => unknown) => fn(tx),
  },
}));

jest.mock('../../services/auditService', () => ({
  AuditService: jest.fn().mockImplementation(() => ({
    logAction: (...a: unknown[]) => logAction(...a),
  })),
}));

const emptyReferentials = {
  tunisianPartners: [] as string[],
  foreignPartners: [] as string[],
  implementationPartners: [] as string[],
  financialPartners: [] as string[],
  projectManagers: [] as string[],
  contactNames: [] as string[],
  responsibleDepartments: [] as string[],
  multilateralEmails: [] as string[],
};
const getSettings = jest.fn();

jest.mock('../../services/adminSettingsService', () => ({
  AdminSettingsService: jest.fn().mockImplementation(() => ({
    getSettings: () => getSettings(),
  })),
}));

const service = new ProjectService();

const USER_ID = 'user-1';
const START = '2025-01-01T00:00:00.000Z';
const END = '2025-12-31T00:00:00.000Z';

const validBilateral = {
  type: 'bilateral',
  name: 'Projet bilatéral',
  startDate: START,
  endDate: END,
  acronym: 'BIL',
  projectType: 'Coopération technique',
  continent: 'Afrique',
  country: 'Tunisie',
  tunisianPartner: 'Partenaire TN',
  foreignPartner: 'Partenaire FR',
  domains: ['Santé'],
};

function existingProject(overrides: Record<string, unknown> = {}) {
  return {
    id: 'project-1',
    name: 'Projet bilatéral',
    type: 'bilateral',
    createdBy: USER_ID,
    acronym: 'BIL',
    startDate: new Date(START),
    endDate: new Date(END),
    activities: [],
    materials: [],
    ...overrides,
  };
}

beforeEach(() => {
  getSettings.mockResolvedValue(emptyReferentials);
  logAction.mockResolvedValue(undefined);
  tx.project.findMany.mockResolvedValue([]);
  tx.project.create.mockResolvedValue({
    id: 'project-1',
    name: 'Projet bilatéral',
    displayCode: 'BILL-1',
  });
  tx.project.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    ...existingProject(),
    ...data,
    activities: [],
    materials: [],
  }));
  tx.project.delete.mockResolvedValue({ id: 'project-1' });
});

describe('ProjectService.createProject', () => {
  test('crée le projet et journalise la création dans la même transaction', async () => {
    const project = await service.createProject(validBilateral, USER_ID);

    expect(project).toMatchObject({ id: 'project-1' });
    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'creation',
      'project-1',
      'Projet bilatéral',
      'Projet créé: Projet bilatéral',
      tx
    );
  });

  test('rattache le projet à son créateur', async () => {
    await service.createProject(validBilateral, USER_ID);

    expect(tx.project.create.mock.calls[0][0].data.user).toEqual({
      connect: { id: USER_ID },
    });
  });

  test('attribue un code projet lisible (BILL-n)', async () => {
    await service.createProject(validBilateral, USER_ID);

    expect(tx.project.create.mock.calls[0][0].data.displayCode).toBe('BILL-1');
  });

  test('rejette une entrée invalide sans rien écrire', async () => {
    await expect(
      service.createProject({ ...validBilateral, name: '' }, USER_ID)
    ).rejects.toThrow();
    expect(tx.project.create).not.toHaveBeenCalled();
    expect(logAction).not.toHaveBeenCalled();
  });

  test('rejette une période inversée', async () => {
    await expect(
      service.createProject(
        { ...validBilateral, startDate: END, endDate: START },
        USER_ID
      )
    ).rejects.toThrow();
    expect(tx.project.create).not.toHaveBeenCalled();
  });
});

describe('ProjectService.getUserProjects', () => {
  test('ne filtre pas pour un admin', async () => {
    prismaProject.findMany.mockResolvedValue([]);

    await service.getUserProjects(USER_ID, true);

    expect(prismaProject.findMany.mock.calls[0][0].where).toBeUndefined();
  });

  test('ne filtre pas non plus pour un utilisateur standard (lecture ouverte)', async () => {
    prismaProject.findMany.mockResolvedValue([]);

    await service.getUserProjects(USER_ID, false);

    expect(prismaProject.findMany.mock.calls[0][0].where).toBeUndefined();
  });

  test('trie du plus récent au plus ancien', async () => {
    prismaProject.findMany.mockResolvedValue([]);

    await service.getUserProjects(USER_ID, true);

    expect(prismaProject.findMany.mock.calls[0][0].orderBy).toEqual({
      createdAt: 'desc',
    });
  });
});

describe('ProjectService.getProjectById', () => {
  test('retourne le projet du propriétaire', async () => {
    prismaProject.findUnique.mockResolvedValue(existingProject());

    await expect(
      service.getProjectById('project-1', USER_ID, false)
    ).resolves.toMatchObject({ id: 'project-1' });
  });

  test('autorise la lecture du projet d’un autre utilisateur', async () => {
    prismaProject.findUnique.mockResolvedValue(
      existingProject({ createdBy: 'autre' })
    );

    await expect(
      service.getProjectById('project-1', USER_ID, false)
    ).resolves.toMatchObject({ id: 'project-1' });
  });

  test('autorise un admin sur le projet d’un autre utilisateur', async () => {
    prismaProject.findUnique.mockResolvedValue(
      existingProject({ createdBy: 'autre' })
    );

    await expect(
      service.getProjectById('project-1', USER_ID, true)
    ).resolves.toBeTruthy();
  });

  test('signale un projet inexistant', async () => {
    prismaProject.findUnique.mockResolvedValue(null);

    await expect(
      service.getProjectById('inconnu', USER_ID, true)
    ).rejects.toThrow('Projet non trouvé');
  });
});

describe('ProjectService.updateProject', () => {
  test('applique un patch partiel et journalise la modification', async () => {
    tx.project.findUnique.mockResolvedValue(existingProject());

    await service.updateProject(
      'project-1',
      { type: 'bilateral', name: 'Projet modifié' },
      USER_ID,
      false
    );

    expect(tx.project.update.mock.calls[0][0].data).toEqual({
      name: 'Projet modifié',
    });
    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'modification',
      'project-1',
      'BIL',
      'Modification du projet « BIL » : nom (Projet bilatéral → Projet modifié)',
      tx
    );
  });

  test('ne journalise pas une mise à jour sans changement sur le projet', async () => {
    tx.project.findUnique.mockResolvedValue(existingProject());

    await service.updateProject(
      'project-1',
      { type: 'bilateral', name: 'Projet bilatéral' },
      USER_ID,
      false
    );

    expect(logAction).not.toHaveBeenCalled();
  });

  test('recalcule la durée quand les deux dates sont fournies', async () => {
    tx.project.findUnique.mockResolvedValue(existingProject());

    await service.updateProject(
      'project-1',
      { type: 'bilateral', startDate: START, endDate: END },
      USER_ID,
      false
    );

    expect(tx.project.update.mock.calls[0][0].data).toMatchObject({
      startDate: new Date(START),
      endDate: new Date(END),
      durationString: '364 jours',
    });
  });

  test.each([
    ['startDate seule', { startDate: START }],
    ['endDate seule', { endDate: END }],
  ])('refuse %s', async (_label, dates) => {
    tx.project.findUnique.mockResolvedValue(existingProject());

    await expect(
      service.updateProject(
        'project-1',
        { type: 'bilateral', ...dates },
        USER_ID,
        false
      )
    ).rejects.toThrow('startDate et endDate doivent être fournis ensemble');
  });

  test('refuse une période inversée', async () => {
    tx.project.findUnique.mockResolvedValue(existingProject());

    await expect(
      service.updateProject(
        'project-1',
        { type: 'bilateral', startDate: END, endDate: START },
        USER_ID,
        false
      )
    ).rejects.toThrow('Date fin doit être après date début');
    expect(tx.project.update).not.toHaveBeenCalled();
  });

  test('refuse de changer le type d’un projet existant', async () => {
    tx.project.findUnique.mockResolvedValue(existingProject({ type: 'bilateral' }));

    await expect(
      service.updateProject('project-1', { type: 'multilateral' }, USER_ID, false)
    ).rejects.toThrow('Le type de projet ne peut pas être modifié');
  });

  test("un user non-créateur ne reçoit plus de 403 (ownership check supprimé)", async () => {
    tx.project.findUnique.mockResolvedValue(
      existingProject({ createdBy: 'autre' })
    );

    try {
      await service.updateProject('project-1', { type: 'bilateral' }, USER_ID, false);
    } catch (e) {
      expect((e as Error).message).not.toBe('Non autorisé');
    }
  });

  test('signale un projet inexistant', async () => {
    tx.project.findUnique.mockResolvedValue(null);

    await expect(
      service.updateProject('inconnu', { type: 'bilateral' }, USER_ID, true)
    ).rejects.toThrow('Projet non trouvé');
  });
});

describe('ProjectService.deleteProject', () => {
  test('supprime le projet et journalise la suppression', async () => {
    tx.project.findUnique.mockResolvedValue(existingProject());

    await service.deleteProject('project-1', USER_ID, false);

    expect(tx.project.delete).toHaveBeenCalledWith({ where: { id: 'project-1' } });
    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'suppression',
      'project-1',
      'Projet bilatéral',
      'Projet supprimé: Projet bilatéral',
      tx
    );
  });

  test('refuse la suppression du projet d’un autre utilisateur', async () => {
    tx.project.findUnique.mockResolvedValue(
      existingProject({ createdBy: 'autre' })
    );

    await expect(
      service.deleteProject('project-1', USER_ID, false)
    ).rejects.toThrow('Non autorisé');
    expect(tx.project.delete).not.toHaveBeenCalled();
  });

  test('autorise un admin à supprimer le projet d’un autre utilisateur', async () => {
    tx.project.findUnique.mockResolvedValue(
      existingProject({ createdBy: 'autre' })
    );

    await service.deleteProject('project-1', USER_ID, true);

    expect(tx.project.delete).toHaveBeenCalled();
  });

  test('signale un projet inexistant', async () => {
    tx.project.findUnique.mockResolvedValue(null);

    await expect(
      service.deleteProject('inconnu', USER_ID, true)
    ).rejects.toThrow('Projet non trouvé');
  });
});

describe('ProjectService — valeurs hors référentiel', () => {
  const bilateral = existingProject({ tunisianPartner: 'Ministère', foreignPartner: 'GIZ' });

  beforeEach(() => {
    getSettings.mockResolvedValue({
      ...emptyReferentials,
      tunisianPartners: ['AAA'],
      foreignPartners: ['BBB'],
      multilateralEmails: ['a@site.tn'],
    });
    tx.project.findUnique.mockResolvedValue(bilateral);
  });

  test.each(['user', 'admin'] as const)('accepte des partenaires inchangés (%s)', async (profile) => {
    await service.updateProject(
      'project-1',
      { type: 'bilateral', tunisianPartner: 'Ministère', foreignPartner: 'GIZ' },
      USER_ID,
      profile === 'admin',
      profile
    );
    expect(tx.project.update).toHaveBeenCalled();
  });

  test('refuse une nouvelle valeur hors référentiel', async () => {
    await expect(
      service.updateProject(
        'project-1',
        { type: 'bilateral', tunisianPartner: 'Inconnu', foreignPartner: 'GIZ' },
        USER_ID,
        false,
        'user'
      )
    ).rejects.toThrow('tunisianPartner');
    expect(tx.project.update).not.toHaveBeenCalled();
  });

  test("compare l'e-mail à la colonne emailMultilateral", async () => {
    tx.project.findUnique.mockResolvedValue(
      existingProject({ type: 'multilateral', emailMultilateral: 'ancien@site.tn' })
    );
    const update = (email: string) =>
      service.updateProject('project-1', { type: 'multilateral', email }, USER_ID, true);

    await expect(update('ancien@site.tn')).resolves.toBeTruthy();
    await expect(update('nouveau@site.tn')).rejects.toThrow('email');
  });

  test('refuse à la création une valeur hors référentiel', async () => {
    await expect(service.createProject(validBilateral, USER_ID)).rejects.toThrow('référentiel');
  });
});
