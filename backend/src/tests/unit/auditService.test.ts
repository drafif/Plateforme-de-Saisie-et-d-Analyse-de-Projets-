import type { Prisma } from '@prisma/client';
import { AuditService } from '../../services/auditService';

const prismaUserFindUnique = jest.fn();
const prismaAuditCreate = jest.fn();
const prismaAuditFindMany = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    user: { findUnique: (...a: unknown[]) => prismaUserFindUnique(...a) },
    auditLog: {
      create: (...a: unknown[]) => prismaAuditCreate(...a),
      findMany: (...a: unknown[]) => prismaAuditFindMany(...a),
    },
  },
}));

const service = new AuditService();

function transactionClient() {
  const findUnique = jest.fn().mockResolvedValue({
    firstName: 'Ahmed',
    lastName: 'Ben Ali',
  });
  const create = jest.fn().mockResolvedValue({ id: 'log-1' });
  return {
    tx: {
      user: { findUnique },
      auditLog: { create },
    } as unknown as Prisma.TransactionClient,
    findUnique,
    create,
  };
}

beforeEach(() => {
  prismaUserFindUnique.mockResolvedValue({
    firstName: 'Ahmed',
    lastName: 'Ben Ali',
  });
  prismaAuditCreate.mockResolvedValue({ id: 'log-1' });
});

describe('AuditService.logAction', () => {
  test('enregistre une entrée complète avec le nom affiché de l’auteur', async () => {
    await service.logAction(
      'user-1',
      'creation',
      'project-1',
      'Projet A',
      'Projet créé: Projet A'
    );

    expect(prismaAuditCreate).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        userDisplayName: 'Ahmed Ben Ali',
        actionType: 'creation',
        projectId: 'project-1',
        projectLabel: 'Projet A',
        description: 'Projet créé: Projet A',
      },
    });
  });

  test('utilise le client transactionnel quand il est fourni', async () => {
    const { tx, findUnique, create } = transactionClient();

    await service.logAction('user-1', 'creation', 'p1', 'A', 'desc', tx);

    expect(create).toHaveBeenCalledTimes(1);
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(prismaAuditCreate).not.toHaveBeenCalled();
    expect(prismaUserFindUnique).not.toHaveBeenCalled();
  });

  test('retombe sur « Utilisateur inconnu » si l’auteur n’existe plus', async () => {
    prismaUserFindUnique.mockResolvedValue(null);

    await service.logAction('ghost', 'suppression', null, null, 'desc');

    expect(prismaAuditCreate.mock.calls[0][0].data.userDisplayName).toBe(
      'Utilisateur inconnu'
    );
  });

  test('accepte un projet nul pour les actions hors projet', async () => {
    await service.logAction('user-1', 'exportation', null, null, 'Export global');

    expect(prismaAuditCreate.mock.calls[0][0].data).toMatchObject({
      projectId: null,
      projectLabel: null,
    });
  });

  test('ne laisse pas d’espace résiduel quand le nom de famille est vide', async () => {
    prismaUserFindUnique.mockResolvedValue({ firstName: 'Ahmed', lastName: '' });

    await service.logAction('user-1', 'creation', 'p1', 'A', 'desc');

    expect(prismaAuditCreate.mock.calls[0][0].data.userDisplayName).toBe('Ahmed');
  });

  test('ne charge que le prénom et le nom de l’auteur', async () => {
    await service.logAction('user-1', 'creation', 'p1', 'A', 'desc');

    expect(prismaUserFindUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { firstName: true, lastName: true },
    });
  });

  test('propage l’échec d’écriture pour ne pas masquer une perte de piste d’audit', async () => {
    prismaAuditCreate.mockRejectedValue(new Error('deadlock détecté'));

    await expect(
      service.logAction('user-1', 'creation', 'p1', 'A', 'desc')
    ).rejects.toThrow('deadlock détecté');
  });
});

describe('AuditService.listAuditLogs', () => {
  test('un admin voit tous les journaux', async () => {
    prismaAuditFindMany.mockResolvedValue([]);

    await service.listAuditLogs(true, 'admin-1');

    expect(prismaAuditFindMany).toHaveBeenCalledWith({
      where: undefined,
      orderBy: { timestamp: 'desc' },
    });
  });

  test('un utilisateur ne voit que ses propres journaux', async () => {
    prismaAuditFindMany.mockResolvedValue([]);

    await service.listAuditLogs(false, 'user-1');

    expect(prismaAuditFindMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: { timestamp: 'desc' },
    });
  });

  test('trie du plus récent au plus ancien', async () => {
    prismaAuditFindMany.mockResolvedValue([]);

    await service.listAuditLogs(true, 'admin-1');

    expect(prismaAuditFindMany.mock.calls[0][0].orderBy).toEqual({
      timestamp: 'desc',
    });
  });
});
