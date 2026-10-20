import { prisma } from '../config/database';
import {
  CreateProjectSchema,
  UpdateProjectSchema,
} from '../schemas/projectSchemas';
import { AuditService } from './auditService';
import {
  describeProjectChanges,
  NO_PROJECT_FIELD_CHANGES_MESSAGE,
} from '../utils/projectChangesDescriptor';
import {
  buildModificationAuditDescription,
  getProjectLabel,
} from '../utils/projectAuditLabels';
import { generateNextDisplayCode } from '../utils/projectDisplayCode';
import {
  applyProjectDateUpdate,
  mapCreateProjectToDb,
  mapUpdateProjectToDb,
} from './projectMapper';

const auditService = new AuditService();

const projectInclude = {
  activities: { orderBy: { activityIndex: 'asc' as const } },
  materials: true,
};

export class ProjectService {
  async createProject(data: unknown, userId: string) {
    return prisma.$transaction(async (tx) => {
      const validated = CreateProjectSchema.parse(data);
      const displayCode = await generateNextDisplayCode(validated.type, tx);
      const project = await tx.project.create({
        data: {
          ...mapCreateProjectToDb(validated, userId),
          displayCode,
        },
        include: projectInclude,
      });

      await auditService.logAction(
        userId,
        'creation',
        project.id,
        project.name,
        `Projet créé: ${project.name}`,
        tx
      );

      return project;
    });
  }

  async getUserProjects(userId: string, isAdmin: boolean) {
    // Tous les utilisateurs peuvent voir tous les projets
    // La traçabilité est assurée par les audit logs
    return prisma.project.findMany({
      include: {
        ...projectInclude,
        user: { select: { firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProjectById(projectId: string, userId: string, isAdmin: boolean) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        ...projectInclude,
        user: { select: { firstName: true, lastName: true, email: true } },
      },
    });

    if (!project) {
      throw new Error('Projet non trouvé');
    }

    return project;
  }

  async updateProject(
    projectId: string,
    data: unknown,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.project.findUnique({
        where: { id: projectId },
        include: { activities: true, materials: true },
      });

      if (!existing) {
        throw new Error('Projet non trouvé');
      }

      const validated = UpdateProjectSchema.parse(data);
      let updateData = mapUpdateProjectToDb(validated, existing.type);

      if (validated.startDate && validated.endDate) {
        updateData = applyProjectDateUpdate(
          updateData,
          validated.startDate,
          validated.endDate
        );
      } else if (validated.startDate || validated.endDate) {
        throw new Error('startDate et endDate doivent être fournis ensemble');
      }

      const updated = await tx.project.update({
        where: { id: projectId },
        data: updateData,
        include: projectInclude,
      });

      const changeDetail = describeProjectChanges(existing, updated);
      if (changeDetail !== NO_PROJECT_FIELD_CHANGES_MESSAGE) {
        await auditService.logAction(
          userId,
          'modification',
          projectId,
          getProjectLabel(updated),
          buildModificationAuditDescription(existing, updated, changeDetail),
          tx
        );
      }

      return updated;
    });
  }

  async deleteProject(projectId: string, userId: string, isAdmin: boolean) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.project.findUnique({ where: { id: projectId } });
      
      if (!existing) {
        throw new Error('Projet non trouvé');
      }

      await tx.project.delete({ where: { id: projectId } });

      await auditService.logAction(
        userId,
        'suppression',
        projectId,
        existing.name,
        `Projet supprimé: ${existing.name}`,
        tx
      );
    });
  }
}
