import { prisma } from '../config/database';
import {
  CreateActivitySchema,
  UpdateActivitySchema,
} from '../schemas/activitySchemas';
import {
  activityUpdateHasChanges,
  describeActivityModification,
} from '../utils/entityAuditDescriptions';
import { getProjectLabel } from '../utils/projectAuditLabels';
import { AuditService } from './auditService';

const auditService = new AuditService();

export class ActivityService {
  async listByProject(projectId: string, userId: string, isAdmin: boolean) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    
    if (!project) {
      throw new Error('Projet non trouvé');
    }

    return prisma.activity.findMany({
      where: { projectId },
      orderBy: { activityIndex: 'asc' },
    });
  }

  async createActivity(
    projectId: string,
    data: unknown,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      
      if (!project) {
        throw new Error('Projet non trouvé');
      }

      const validated = CreateActivitySchema.parse(data);
      const maxIndex = await tx.activity.aggregate({
        where: { projectId },
        _max: { activityIndex: true },
      });
      const activityIndex = (maxIndex._max.activityIndex ?? 0) + 1;

      const activity = await tx.activity.create({
        data: {
          projectId,
          activityIndex,
          label: validated.label,
          status: validated.status,
          beneficiaries: validated.beneficiaries,
          result: validated.result,
          startDate: new Date(validated.startDate),
          endDate: new Date(validated.endDate),
        },
      });

      await auditService.logAction(
        userId,
        'creation',
        projectId,
        project.name,
        `Activité créée: ${activity.label}`,
        tx
      );

      return activity;
    });
  }

  async updateActivity(
    projectId: string,
    activityId: string,
    data: unknown,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      
      if (!project) {
        throw new Error('Projet non trouvé');
      }

      const existing = await tx.activity.findFirst({
        where: { id: activityId, projectId },
      });
      if (!existing) {
        throw new Error('Activité non trouvée');
      }

      const validated = UpdateActivitySchema.parse(data);

      if (!activityUpdateHasChanges(existing, validated)) {
        return existing;
      }

      const activity = await tx.activity.update({
        where: { id: activityId },
        data: {
          ...(validated.label !== undefined ? { label: validated.label } : {}),
          ...(validated.status !== undefined ? { status: validated.status } : {}),
          ...(validated.beneficiaries !== undefined
            ? { beneficiaries: validated.beneficiaries }
            : {}),
          ...(validated.result !== undefined ? { result: validated.result } : {}),
          ...(validated.startDate !== undefined
            ? { startDate: new Date(validated.startDate) }
            : {}),
          ...(validated.endDate !== undefined
            ? { endDate: new Date(validated.endDate) }
            : {}),
        },
      });

      await auditService.logAction(
        userId,
        'modification',
        projectId,
        getProjectLabel(project),
        describeActivityModification(existing, validated),
        tx
      );

      return activity;
    });
  }

  async deleteActivity(
    projectId: string,
    activityId: string,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      
      if (!project) {
        throw new Error('Projet non trouvé');
      }

      const existing = await tx.activity.findFirst({
        where: { id: activityId, projectId },
      });
      if (!existing) {
        throw new Error('Activité non trouvée');
      }

      await tx.activity.delete({ where: { id: activityId } });

      await auditService.logAction(
        userId,
        'suppression',
        projectId,
        project.name,
        `Activité supprimée: ${existing.label}`,
        tx
      );
    });
  }
}
