import { prisma } from '../config/database';
import {
  CreateActivitySchema,
  UpdateActivitySchema,
} from '../schemas/activitySchemas';
import {
  normalizeBeneficiaries,
  resolveBeneficiaries,
  toBeneficiariesJson,
} from '../utils/activityBeneficiaries';
import { assertActivityRules, assertPlannedUnchanged } from '../utils/activityRules';
import {
  activityUpdateHasChanges,
  describeActivityModification,
  type ActivityPatch,
} from '../utils/entityAuditDescriptions';
import { getProjectLabel } from '../utils/projectAuditLabels';
import { AuditService } from './auditService';
import { assertProjectExists } from './projectAccess';

const auditService = new AuditService();

function toDate(value: string | null | undefined): Date | null {
  return value ? new Date(value) : null;
}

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
      assertProjectExists(project);

      const validated = CreateActivitySchema.parse(data);
      const beneficiaries = resolveBeneficiaries(validated.beneficiaries, validated.status);
      assertActivityRules({ ...validated, beneficiaries }, project);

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
          beneficiaries: toBeneficiariesJson(beneficiaries),
          result: validated.result,
          startDate: toDate(validated.startDate),
          endDate: toDate(validated.endDate),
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
      assertProjectExists(project);

      const existing = await tx.activity.findFirst({
        where: { id: activityId, projectId },
      });
      if (!existing) {
        throw new Error('Activité non trouvée');
      }

      const input = UpdateActivitySchema.parse(data);
      const status = input.status ?? existing.status;
      const previous = normalizeBeneficiaries(existing.beneficiaries, existing.status);
      const beneficiaries = resolveBeneficiaries(input.beneficiaries ?? previous, status, previous);
      const { beneficiaries: _input, ...fields } = input;
      const validated: ActivityPatch = {
        ...fields,
        ...(JSON.stringify(beneficiaries) !== JSON.stringify(previous) ? { beneficiaries } : {}),
      };

      if (!activityUpdateHasChanges(existing, validated)) {
        return existing;
      }

      // Les règles portent sur l'état final, pas seulement sur les champs reçus
      assertActivityRules(
        {
          status,
          beneficiaries,
          result: validated.result !== undefined ? validated.result : existing.result,
          startDate: validated.startDate !== undefined ? validated.startDate : existing.startDate,
          endDate: validated.endDate !== undefined ? validated.endDate : existing.endDate,
        },
        project
      );
      if (existing.status === 'realisee' && status === 'realisee') {
        assertPlannedUnchanged(previous, beneficiaries);
      }

      const activity = await tx.activity.update({
        where: { id: activityId },
        data: {
          ...(validated.label !== undefined ? { label: validated.label } : {}),
          ...(validated.status !== undefined ? { status: validated.status } : {}),
          ...(validated.beneficiaries !== undefined
            ? { beneficiaries: toBeneficiariesJson(validated.beneficiaries) }
            : {}),
          ...(validated.result !== undefined ? { result: validated.result } : {}),
          ...(validated.startDate !== undefined
            ? { startDate: toDate(validated.startDate) }
            : {}),
          ...(validated.endDate !== undefined
            ? { endDate: toDate(validated.endDate) }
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
      assertProjectExists(project);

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
