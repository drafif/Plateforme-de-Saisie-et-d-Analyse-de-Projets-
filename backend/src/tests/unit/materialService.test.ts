import { MaterialService } from '../../services/materialService';

const tx = {
  project: { findUnique: jest.fn() },
  material: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  adminSettings: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

const prismaProject = { findUnique: jest.fn() };
const prismaMaterial = { findMany: jest.fn() };
const logAction = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    project: { findUnique: (...a: unknown[]) => prismaProject.findUnique(...a) },
    material: { findMany: (...a: unknown[]) => prismaMaterial.findMany(...a) },
    $transaction: (fn: (client: unknown) => unknown) => fn(tx),
  },
}));

jest.mock('../../services/auditService', () => ({
  AuditService: jest.fn().mockImplementation(() => ({
    logAction: (...a: unknown[]) => logAction(...a),
  })),
}));

const service = new MaterialService();

const USER_ID = 'user-1';
const PROJECT_ID = 'project-1';

const validMaterial = {
  reference: 'MAT-001',
  label: 'Ordinateurs portables',
  quantity: 10,
  price: 2500,
  beneficiary: 'Autre',
};

function storedMaterial(overrides: Record<string, unknown> = {}) {
  return {
    id: 'mat-1',
    projectId: PROJECT_ID,
    reference: 'MAT-001',
    label: 'Ordinateurs portables',
    quantity: 10,
    price: 2500,
    ...overrides,
  };
}

beforeEach(() => {
  logAction.mockResolvedValue(undefined);
  tx.project.findUnique.mockResolvedValue({
    id: PROJECT_ID,
    name: 'Projet A',
    createdBy: USER_ID,
  });
  tx.material.create.mockResolvedValue({
    id: 'mat-1',
    label: 'Ordinateurs portables',
    beneficiary: 'Autre',
  });
  tx.material.update.mockResolvedValue({ id: 'mat-1', label: 'Modifié' });
  tx.material.delete.mockResolvedValue({ id: 'mat-1' });
  tx.adminSettings.findFirst.mockResolvedValue({
    id: 'settings-1',
    materialBeneficiaries: ['Autre'],
  });
  tx.adminSettings.update.mockResolvedValue({ id: 'settings-1' });
});

describe('MaterialService.listByProject', () => {
  test('liste les matériels par date de création croissante', async () => {
    prismaProject.findUnique.mockResolvedValue({ createdBy: USER_ID });
    prismaMaterial.findMany.mockResolvedValue([]);

    await service.listByProject(PROJECT_ID, USER_ID, false);

    expect(prismaMaterial.findMany).toHaveBeenCalledWith({
      where: { projectId: PROJECT_ID },
      orderBy: { createdAt: 'asc' },
    });
  });

  test('autorise la lecture des matériels du projet d’un autre utilisateur', async () => {
    prismaProject.findUnique.mockResolvedValue({ createdBy: 'autre' });
    prismaMaterial.findMany.mockResolvedValue([]);

    await expect(
      service.listByProject(PROJECT_ID, USER_ID, false)
    ).resolves.toEqual([]);
    expect(prismaMaterial.findMany).toHaveBeenCalledTimes(1);
  });
});

describe('MaterialService.createMaterial', () => {
  test('crée le matériel rattaché au projet et journalise', async () => {
    await service.createMaterial(PROJECT_ID, validMaterial, USER_ID, false);

    expect(tx.material.create.mock.calls[0][0].data).toEqual({
      projectId: PROJECT_ID,
      reference: 'MAT-001',
      label: 'Ordinateurs portables',
      quantity: 10,
      price: 2500,
      beneficiary: 'Autre',
    });
    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'creation',
      PROJECT_ID,
      'Projet A',
      'Matériel créé: Ordinateurs portables (bénéficiaire: Autre)',
      tx
    );
  });

  test('rejette un prix nul sans rien écrire', async () => {
    await expect(
      service.createMaterial(
        PROJECT_ID,
        { ...validMaterial, price: 0 },
        USER_ID,
        false
      )
    ).rejects.toThrow();
    expect(tx.material.create).not.toHaveBeenCalled();
  });

  test('rejette une quantité négative', async () => {
    await expect(
      service.createMaterial(
        PROJECT_ID,
        { ...validMaterial, quantity: -1 },
        USER_ID,
        false
      )
    ).rejects.toThrow();
  });

  test('signale un projet inexistant', async () => {
    tx.project.findUnique.mockResolvedValue(null);

    await expect(
      service.createMaterial(PROJECT_ID, validMaterial, USER_ID, false)
    ).rejects.toThrow('Projet non trouvé');
    expect(tx.material.create).not.toHaveBeenCalled();
  });
});

describe('MaterialService.updateMaterial', () => {
  test('n’envoie que les champs fournis', async () => {
    tx.material.findFirst.mockResolvedValue(storedMaterial());

    await service.updateMaterial(
      PROJECT_ID,
      'mat-1',
      { quantity: 12 },
      USER_ID,
      false
    );

    expect(tx.material.update.mock.calls[0][0].data).toEqual({ quantity: 12 });
  });

  test('ignore un patch vide sans écrire ni journaliser', async () => {
    tx.material.findFirst.mockResolvedValue(storedMaterial());

    await service.updateMaterial(PROJECT_ID, 'mat-1', {}, USER_ID, false);

    expect(tx.material.update).not.toHaveBeenCalled();
    expect(logAction).not.toHaveBeenCalled();
  });

  test('cherche le matériel dans le périmètre du projet', async () => {
    tx.material.findFirst.mockResolvedValue(storedMaterial());

    await service.updateMaterial(PROJECT_ID, 'mat-1', {}, USER_ID, false);

    expect(tx.material.findFirst).toHaveBeenCalledWith({
      where: { id: 'mat-1', projectId: PROJECT_ID },
    });
  });

  test('signale un matériel inexistant', async () => {
    tx.material.findFirst.mockResolvedValue(null);

    await expect(
      service.updateMaterial(PROJECT_ID, 'inconnu', {}, USER_ID, false)
    ).rejects.toThrow('Matériel non trouvé');
    expect(tx.material.update).not.toHaveBeenCalled();
  });

  test('rejette un patch invalide', async () => {
    tx.material.findFirst.mockResolvedValue(storedMaterial());

    await expect(
      service.updateMaterial(PROJECT_ID, 'mat-1', { price: -5 }, USER_ID, false)
    ).rejects.toThrow();
    expect(tx.material.update).not.toHaveBeenCalled();
  });
});

describe('MaterialService.deleteMaterial', () => {
  test('supprime le matériel et journalise avec son ancien libellé', async () => {
    tx.material.findFirst.mockResolvedValue({ id: 'mat-1', label: 'Ordinateur' });

    await service.deleteMaterial(PROJECT_ID, 'mat-1', USER_ID, false);

    expect(tx.material.delete).toHaveBeenCalledWith({ where: { id: 'mat-1' } });
    expect(logAction).toHaveBeenCalledWith(
      USER_ID,
      'suppression',
      PROJECT_ID,
      'Projet A',
      'Matériel supprimé: Ordinateur',
      tx
    );
  });

  test('signale un matériel inexistant', async () => {
    tx.material.findFirst.mockResolvedValue(null);

    await expect(
      service.deleteMaterial(PROJECT_ID, 'inconnu', USER_ID, false)
    ).rejects.toThrow('Matériel non trouvé');
  });

  test('autorise un admin sur le projet d’un autre utilisateur', async () => {
    tx.project.findUnique.mockResolvedValue({
      name: 'Projet A',
      createdBy: 'autre',
    });
    tx.material.findFirst.mockResolvedValue({ id: 'mat-1', label: 'Ordinateur' });

    await service.deleteMaterial(PROJECT_ID, 'mat-1', USER_ID, true);

    expect(tx.material.delete).toHaveBeenCalled();
  });
});

describe('MaterialService — projet créé par un autre utilisateur', () => {
  beforeEach(() => {
    tx.project.findUnique.mockResolvedValue({ name: 'Projet A', createdBy: 'autre' });
    tx.material.findFirst.mockResolvedValue({ id: 'mat-1', ...validMaterial });
  });

  test.each([
    ['creation', () => service.createMaterial(PROJECT_ID, validMaterial, USER_ID, false)],
    ['modification', () => service.updateMaterial(PROJECT_ID, 'mat-1', { quantity: 99 }, USER_ID, false)],
    ['suppression', () => service.deleteMaterial(PROJECT_ID, 'mat-1', USER_ID, false)],
  ])('%s autorisée et journalisée', async (action, run) => {
    await run();
    expect(logAction.mock.calls[0].slice(0, 3)).toEqual([USER_ID, action, PROJECT_ID]);
  });
});
