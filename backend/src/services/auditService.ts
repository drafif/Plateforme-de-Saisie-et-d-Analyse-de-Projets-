import type { AuditActionType, Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import type { ListAuditLogsQuery } from '../schemas/auditLogSchemas';

type TransactionClient = Prisma.TransactionClient;

/** Libellés affichés, sans accents : la recherche porte aussi sur le type d'action. */
const ACTION_SEARCH_LABELS: Record<AuditActionType, string> = {
  creation: 'creation',
  modification: 'modification',
  suppression: 'suppression',
  exportation: 'exportation',
};

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Prisma n'échappe pas les jokers LIKE : « 50% » doit rester une recherche littérale. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function buildSearchFilter(search: string): Prisma.AuditLogWhereInput {
  const contains = escapeLike(search);
  const needle = normalize(search);
  const actionTypes = (Object.keys(ACTION_SEARCH_LABELS) as AuditActionType[]).filter((type) =>
    ACTION_SEARCH_LABELS[type].includes(needle)
  );
  return {
    OR: [
      { description: { contains } },
      { userDisplayName: { contains } },
      { projectLabel: { contains } },
      { projectId: { contains } },
      ...(actionTypes.length > 0 ? [{ actionType: { in: actionTypes } }] : []),
    ],
  };
}

export class AuditService {
  async logAction(
    userId: string,
    actionType: AuditActionType,
    projectId: string | null,
    projectLabel: string | null,
    description: string,
    tx?: TransactionClient
  ): Promise<void> {
    const client = tx ?? prisma;

    const user = await client.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true },
    });

    const userDisplayName = user
      ? `${user.firstName} ${user.lastName}`.trim()
      : 'Utilisateur inconnu';

    await client.auditLog.create({
      data: {
        userId,
        userDisplayName,
        actionType,
        projectId,
        projectLabel,
        description,
      },
    });
  }

  async listAuditLogs(isAdmin: boolean, userId: string, query: ListAuditLogsQuery) {
    const { page, pageSize, search, actionType, projectId, from, to, sortBy, sortOrder } = query;

    const where: Prisma.AuditLogWhereInput = {
      ...(isAdmin ? {} : { userId }),
      ...(actionType ? { actionType } : {}),
      ...(projectId ? { projectId } : {}),
      ...(from || to
        ? {
            timestamp: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
      ...(search ? buildSearchFilter(search) : {}),
    };

    // `id` départage les horodatages égaux, dans le même sens pour que MySQL
    // parcoure l'index `timestamp` au lieu de trier toute la table.
    const orderBy: Prisma.AuditLogOrderByWithRelationInput[] =
      sortBy === 'timestamp'
        ? [{ timestamp: sortOrder }, { id: sortOrder }]
        : [{ [sortBy]: sortOrder }, { timestamp: 'desc' }, { id: 'desc' }];

    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { data, total, page, pageSize };
  }
}
