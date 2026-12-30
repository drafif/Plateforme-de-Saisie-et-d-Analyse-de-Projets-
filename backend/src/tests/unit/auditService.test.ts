import type { Prisma } from '@prisma/client';
import { ListAuditLogsQuerySchema } from '../../schemas/auditLogSchemas';
import { AuditService } from '../../services/auditService';

const prismaUserFindUnique = jest.fn();
const prismaAuditCreate = jest.fn();
const prismaAuditFindMany = jest.fn();
const prismaAuditCount = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    user: { findUnique: (...a: unknown[]) => prismaUserFindUnique(...a) },
    auditLog: {
      create: (...a: unknown[]) => prismaAuditCreate(...a),
      findMany: (...a: unknown[]) => prismaAuditFindMany(...a),
      count: (...a: unknown[]) => prismaAuditCount(...a),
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
  const list = (params: Record<string, unknown> = {}, isAdmin = true, userId = 'admin-1') =>
    service.listAuditLogs(isAdmin, userId, ListAuditLogsQuerySchema.parse(params));

  beforeEach(() => {
    prismaAuditFindMany.mockResolvedValue([{ id: 'log-1' }]);
    prismaAuditCount.mockResolvedValue(60);
  });

  test('renvoie la première page de 25, du plus récent au plus ancien, avec le total', async () => {
    await expect(list()).resolves.toEqual({
      data: [{ id: 'log-1' }],
      total: 60,
      page: 1,
      pageSize: 25,
    });
    expect(prismaAuditFindMany).toHaveBeenCalledWith({
      where: {},
      orderBy: [{ timestamp: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 25,
    });
  });

  test('décale la lecture selon la page', async () => {
    await list({ page: '3', pageSize: '10' });
    expect(prismaAuditFindMany.mock.calls[0][0]).toMatchObject({ skip: 20, take: 10 });
  });

  test('un utilisateur reste limité à ses journaux, même avec une recherche', async () => {
    await list({ search: 'budget' }, false, 'user-1');
    expect(prismaAuditFindMany.mock.calls[0][0].where).toMatchObject({ userId: 'user-1' });
    expect(prismaAuditCount.mock.calls[0][0].where).toMatchObject({ userId: 'user-1' });
  });

  test('applique type, projet et période, au total comme à la page', async () => {
    const projectId = '550e8400-e29b-41d4-a716-446655440000';
    await list({
      actionType: 'creation',
      projectId,
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-01-31T23:59:59.999Z',
    });
    const where = {
      actionType: 'creation',
      projectId,
      timestamp: {
        gte: new Date('2026-01-01T00:00:00.000Z'),
        lte: new Date('2026-01-31T23:59:59.999Z'),
      },
    };
    expect(prismaAuditFindMany.mock.calls[0][0].where).toEqual(where);
    expect(prismaAuditCount).toHaveBeenCalledWith({ where });
  });

  test('la recherche porte sur les textes et le libellé du type, accents ignorés', async () => {
    await list({ search: 'Créa' });
    expect(prismaAuditFindMany.mock.calls[0][0].where.OR).toEqual([
      { description: { contains: 'Créa' } },
      { userDisplayName: { contains: 'Créa' } },
      { projectLabel: { contains: 'Créa' } },
      { projectId: { contains: 'Créa' } },
      { actionType: { in: ['creation'] } },
    ]);
  });

  test('échappe les jokers LIKE', async () => {
    await list({ search: '50%_a' });
    expect(prismaAuditFindMany.mock.calls[0][0].where.OR[0]).toEqual({
      description: { contains: '50\\%\\_a' },
    });
  });

  test('départage un tri secondaire par date décroissante', async () => {
    await list({ sortBy: 'userDisplayName', sortOrder: 'asc' });
    expect(prismaAuditFindMany.mock.calls[0][0].orderBy).toEqual([
      { userDisplayName: 'asc' },
      { timestamp: 'desc' },
      { id: 'desc' },
    ]);
  });
});
