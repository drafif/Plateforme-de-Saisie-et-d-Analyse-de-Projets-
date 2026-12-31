import { ActivityService } from '../../services/activityService';

const tx = {
  project: { findUnique: jest.fn() },
  activity: {
    aggregate: jest.fn(),
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

const prismaProject = { findUnique: jest.fn() };
const prismaActivity = { findMany: jest.fn() };
const logAction = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    project: { findUnique: (...a: unknown[]) => prismaProject.findUnique(...a) },
    activity: { findMany: (...a: unknown[]) => prismaActivity.findMany(...a) },
    $transaction: (fn: (client: unknown) => unknown) => fn(tx),
  },
}));

jest.mock('../../services/auditService', () => ({
  AuditService: jest.fn().mockImplementation(() => ({
    logAction: (...a: unknown[]) => logAction(...a),
  })),
}));

const service = new ActivityService();

const USER_ID = 'user-1';
const PROJECT_ID = 'project-1';
const START = '2025-01-01T00:00:00.000Z';
const END = '2025-06-30T00:00:00.000Z';

const PERIOD = {
  startDate: new Date('2025-01-01T00:00:00.000Z'),
  endDate: new Date('2025-12-31T00:00:00.000Z'),
};

const validActivity = {
  label: 'Atelier de formation',
  status: 'planifiee',
  beneficiaries: [{ label: 'Enseignants', count: 25 }],
  result: '25 enseignants formés',
  startDate: START,
  endDate: END,
};

function ownedProject() {
  return { id: PROJECT_ID, name: 'Projet A', createdBy: USER_ID, type: 'multilateral', ...PERIOD };
}

function storedActivity(overrides: Record<string, unknown> = {}) {
  return {
    id: 'act-1',
    projectId: PROJECT_ID,
    activityIndex: 1,
    label: 'Atelier de formation',
    status: 'planifiee',
    beneficiaries: [{ label: 'Enseignants', count: 25 }],
    result: '25 enseignants formés',
    startDate: new Date(START),
    endDate: new Date(END),
    ...overrides,
  };
}

beforeEach(() => {
  logAction.mockResolvedValue(undefined);
  tx.project.findUnique.mockResolvedValue(ownedProject());
  tx.activity.aggregate.mockResolvedValue({ _max: { activityIndex: null } });
  tx.activity.create.mockResolvedValue({ id: 'act-1', label: 'Atelier de formation' });
  tx.activity.update.mockResolvedValue({ id: 'act-1', label: 'Atelier modifié' });
  tx.activity.delete.mockResolvedValue({ id: 'act-1' });
});

describe('ActivityService.listByProject', () => {
  test('liste les activités triées par index', async () => {
    prismaProject.findUnique.mockResolvedValue(ownedProject());
    prismaActivity.findMany.mockResolvedValue([]);

    await service.listByProject(PROJECT_ID, USER_ID, false);

    expect(prismaActivity.findMany).toHaveBeenCalledWith({
      where: { projectId: PROJECT_ID },
      orderBy: { activityIndex: 'asc' },
    });
  });

  test('autorise la lecture des activités du projet d’un autre utilisateur', async () => {
    prismaProject.findUnique.mockResolvedValue({ createdBy: 'autre' });
    prismaActivity.findMany.mockResolvedValue([]);

    await expect(
      service.listByProject(PROJECT_ID, USER_ID, false)
    ).resolves.toEqual([]);
    expect(prismaActivity.findMany).toHaveBeenCalledTimes(1);
  });

  test('signale un projet inexistant', async () => {
    prismaProject.findUnique.mockResolvedValue(null);

    await expect(
      service.listByProject(PROJECT_ID, USER_ID, true)
    ).rejects.toThrow('Projet non trouvé');
  });
});

describe('ActivityService.createActivity', () => {
  test('attribue l’index 1 à la première activité', async () => {
    await service.createActivity(PROJECT_ID, validActivity, USER_ID, false);

    expect(tx.activity.create.mock.calls[0][0].data.activityIndex).toBe(1);
  });

  test('incrémente l’index à partir du maximum existant', async () => {
    tx.activity.aggregate.mockResolvedValue({ _max: { activityIndex: 7 } });

    await service.createActivity(PROJECT_ID, validActivity, USER_ID, false);

    expect(tx.activity.create.mock.calls[0][0].data.activityIndex).toBe(8);
  });

  test('calcule le maximum sur le seul projet concerné', async () => {
    await service.createActivity(PROJECT_ID, validActivity, USER_ID, false);

    expect(tx.activity.aggregate).toHaveBeenCalledWith({
      where: { projectId: PROJECT_ID },
      _max: { activityIndex: true },
    });
  });

  test('convertit les dates ISO en objets Date', async () => {
    await service.createActivity(PROJECT_ID, validActivity, USER_ID, false);

    expect(tx.activity.create.mock.calls[0][0].data).toMatchObject({
      startDate: new Date(START),
      endDate: new Date(END),
    });
  });

  test('journalise la création avec le libellé de l’activité', async () => {
    await service.createActivity(PROJECT_ID, validActivity, USER_ID, false);

    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'creation',
      PROJECT_ID,
      'Projet A',
      'Activité créée: Atelier de formation',
      tx
    );
  });

  test('accepte une activité sans bénéficiaires', async () => {
    await service.createActivity(
      PROJECT_ID,
      { ...validActivity, beneficiaries: [] },
      USER_ID,
      false
    );

    expect(tx.activity.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ beneficiaries: [] }),
      })
    );
  });

  test('rejette une entrée invalide sans rien écrire', async () => {
    await expect(
      service.createActivity(
        PROJECT_ID,
        { ...validActivity, label: '' },
        USER_ID,
        false
      )
    ).rejects.toThrow();
    expect(tx.activity.create).not.toHaveBeenCalled();
  });

  test('signale un projet inexistant', async () => {
    tx.project.findUnique.mockResolvedValue(null);

    await expect(
      service.createActivity(PROJECT_ID, validActivity, USER_ID, false)
    ).rejects.toThrow('Projet non trouvé');
    expect(tx.activity.aggregate).not.toHaveBeenCalled();
  });
});

describe('ActivityService.updateActivity', () => {
  test('n’envoie que les champs fournis', async () => {
    tx.activity.findFirst.mockResolvedValue(storedActivity({ label: 'Avant' }));

    await service.updateActivity(
      PROJECT_ID,
      'act-1',
      { label: 'Atelier modifié' },
      USER_ID,
      false
    );

    expect(tx.activity.update.mock.calls[0][0].data).toEqual({
      label: 'Atelier modifié',
    });
  });

  test('convertit les dates fournies', async () => {
    tx.activity.findFirst.mockResolvedValue(storedActivity());

    await service.updateActivity(
      PROJECT_ID,
      'act-1',
      { startDate: START, endDate: '2025-12-31T00:00:00.000Z' },
      USER_ID,
      false
    );

    expect(tx.activity.update.mock.calls[0][0].data).toEqual({
      startDate: new Date(START),
      endDate: new Date('2025-12-31T00:00:00.000Z'),
    });
  });

  test('ignore un patch vide sans écrire ni journaliser', async () => {
    const existing = storedActivity();
    tx.activity.findFirst.mockResolvedValue(existing);

    await service.updateActivity(PROJECT_ID, 'act-1', {}, USER_ID, false);

    expect(tx.activity.update).not.toHaveBeenCalled();
    expect(logAction).not.toHaveBeenCalled();
  });

  test('journalise la section et le détail du changement de statut', async () => {
    tx.activity.findFirst.mockResolvedValue(
      storedActivity({ label: 'Placement pro', status: 'planifiee' })
    );
    tx.activity.update.mockResolvedValue(
      storedActivity({ label: 'Placement pro', status: 'realisee' })
    );

    await service.updateActivity(
      PROJECT_ID,
      'act-1',
      { status: 'realisee', beneficiaries: [{ label: 'Enseignants', planned: 25, actual: 20 }] },
      USER_ID,
      false
    );

    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'modification',
      PROJECT_ID,
      'Projet A',
      'Section activités — « Placement pro » : statut (planifiée → réalisée), bénéficiaires (Enseignants réel — → 20)',
      tx
    );
  });

  test('cherche l’activité dans le périmètre du projet', async () => {
    tx.activity.findFirst.mockResolvedValue(storedActivity());

    await service.updateActivity(PROJECT_ID, 'act-1', {}, USER_ID, false);

    expect(tx.activity.findFirst).toHaveBeenCalledWith({
      where: { id: 'act-1', projectId: PROJECT_ID },
    });
  });

  test('signale une activité inexistante', async () => {
    tx.activity.findFirst.mockResolvedValue(null);

    await expect(
      service.updateActivity(PROJECT_ID, 'inconnue', {}, USER_ID, false)
    ).rejects.toThrow('Activité non trouvée');
    expect(tx.activity.update).not.toHaveBeenCalled();
  });
});

describe('ActivityService — prévu, réel et période', () => {
  const update = (data: Record<string, unknown>) =>
    service.updateActivity(PROJECT_ID, 'act-1', data, USER_ID, false);
  const written = () => tx.activity.update.mock.calls[0][0].data;
  const done = (beneficiaries: unknown) => storedActivity({ status: 'realisee', beneficiaries });

  test('crée une activité avec le seul libellé', async () => {
    await service.createActivity(PROJECT_ID, { label: 'Atelier' }, USER_ID, false);
    expect(tx.activity.create.mock.calls[0][0].data).toMatchObject({
      status: 'planifiee',
      startDate: null,
      endDate: null,
      beneficiaries: [],
    });
  });

  test.each([
    ['fin après le projet', { endDate: '2026-01-01T00:00:00.000Z' }],
    ['début avant le projet', { startDate: '2024-12-31T00:00:00.000Z' }],
  ])('refuse %s, même avec une seule date', async (_name, dates) => {
    await expect(
      service.createActivity(PROJECT_ID, { label: 'Atelier', ...dates }, USER_ID, false)
    ).rejects.toThrow('période du projet');
  });

  test('le passage à réalisée exige les effectifs réels', async () => {
    tx.activity.findFirst.mockResolvedValue(storedActivity());
    await expect(update({ status: 'realisee' })).rejects.toThrow('Effectif réel obligatoire');
    expect(tx.activity.update).not.toHaveBeenCalled();
  });

  test('refuse de vider le résultat ou une date d’une activité réalisée', async () => {
    tx.activity.findFirst.mockResolvedValue(done([]));
    await expect(update({ result: '' })).rejects.toThrow('Résultat obligatoire');
    await expect(update({ endDate: null })).rejects.toThrow('Date de fin obligatoire');
  });

  test('verrouille le prévu, mais accepte le réel et un type non prévu', async () => {
    tx.activity.findFirst.mockResolvedValue(done([{ label: 'jeune', planned: 100, actual: 90 }]));
    await expect(
      update({ beneficiaries: [{ label: 'jeune', planned: 90, actual: 90 }] })
    ).rejects.toThrow('verrouillé');
    await expect(update({ beneficiaries: [] })).rejects.toThrow('verrouillé');

    const beneficiaries = [
      { label: 'jeune', planned: 100, actual: 0 },
      { label: 'animateur', planned: 0, actual: 5 },
    ];
    await update({ beneficiaries });
    expect(written()).toEqual({ beneficiaries });
  });

  test('le retour à planifiée efface les réels', async () => {
    tx.activity.findFirst.mockResolvedValue(done([{ label: 'jeune', planned: 100, actual: 90 }]));
    await update({ status: 'planifiee' });
    expect(written()).toEqual({
      status: 'planifiee',
      beneficiaries: [{ label: 'jeune', planned: 100, actual: null }],
    });
  });

  test('l’ancien format met à jour le réel sans perdre le prévu', async () => {
    tx.activity.findFirst.mockResolvedValue(done([{ label: 'jeune', planned: 100, actual: 90 }]));
    await update({ beneficiaries: [{ label: 'jeune', count: 95 }] });
    expect(written().beneficiaries).toEqual([{ label: 'jeune', planned: 100, actual: 95 }]);
  });
});

describe('ActivityService.deleteActivity', () => {
  test('supprime l’activité et journalise avec son ancien libellé', async () => {
    tx.activity.findFirst.mockResolvedValue({ id: 'act-1', label: 'Atelier' });

    await service.deleteActivity(PROJECT_ID, 'act-1', USER_ID, false);

    expect(tx.activity.delete).toHaveBeenCalledWith({ where: { id: 'act-1' } });
    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'suppression',
      PROJECT_ID,
      'Projet A',
      'Activité supprimée: Atelier',
      tx
    );
  });

  test('signale une activité inexistante', async () => {
    tx.activity.findFirst.mockResolvedValue(null);

    await expect(
      service.deleteActivity(PROJECT_ID, 'inconnue', USER_ID, false)
    ).rejects.toThrow('Activité non trouvée');
    expect(tx.activity.delete).not.toHaveBeenCalled();
  });

  test('autorise un admin sur le projet d’un autre utilisateur', async () => {
    tx.project.findUnique.mockResolvedValue({
      name: 'Projet A',
      createdBy: 'autre',
    });
    tx.activity.findFirst.mockResolvedValue({ id: 'act-1', label: 'Atelier' });

    await service.deleteActivity(PROJECT_ID, 'act-1', USER_ID, true);

    expect(tx.activity.delete).toHaveBeenCalled();
  });
});

describe('ActivityService — projet créé par un autre utilisateur', () => {
  beforeEach(() => {
    tx.project.findUnique.mockResolvedValue({ name: 'Projet A', createdBy: 'autre', ...PERIOD });
    tx.activity.findFirst.mockResolvedValue({
      id: 'act-1',
      ...validActivity,
      startDate: new Date(validActivity.startDate),
      endDate: new Date(validActivity.endDate),
    });
  });

  test.each([
    ['creation', () => service.createActivity(PROJECT_ID, validActivity, USER_ID, false)],
    ['modification', () => service.updateActivity(PROJECT_ID, 'act-1', { label: 'Nouveau' }, USER_ID, false)],
    ['suppression', () => service.deleteActivity(PROJECT_ID, 'act-1', USER_ID, false)],
  ])('%s autorisée et journalisée', async (action, run) => {
    await run();
    expect(logAction.mock.calls[0].slice(0, 3)).toEqual([USER_ID, action, PROJECT_ID]);
  });
});
