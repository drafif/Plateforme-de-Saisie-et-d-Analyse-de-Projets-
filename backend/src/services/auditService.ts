import type { AuditActionType, Prisma } from '@prisma/client';
import { prisma } from '../config/database';

type TransactionClient = Prisma.TransactionClient;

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

  async listAuditLogs(isAdmin: boolean, userId: string) {
    return prisma.auditLog.findMany({
      where: isAdmin ? undefined : { userId },
      orderBy: { timestamp: 'desc' },
    });
  }
}
