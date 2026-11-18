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
import { assertCanModifyProject } from './projectAccess';
import {
  applyProjectDateUpdate,
  mapCreateProjectToDb,
  mapUpdateProjectToDb,
} from './projectMapper';
import { AdminSettingsService } from './adminSettingsService';

const adminSettingsService = new AdminSettingsService();

const auditService = new AuditService();

function toCanonicalKey(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Vérifie que les valeurs des 8 champs référentiels existent dans AdminSettings (Option B strict). */
async function assertPartnerFieldsInReferential(
  data: ReturnType<typeof CreateProjectSchema.parse> | ReturnType<typeof UpdateProjectSchema.parse>
): Promise<void> {
  const settings = await adminSettingsService.getSettings();

  const checks: Array<{ field: string; value: string | undefined; list: string[] }> = [];

  if (data.type === 'bilateral') {
    if (data.tunisianPartner !== undefined)
      checks.push({ field: 'tunisianPartner', value: data.tunisianPartner, list: settings.tunisianPartners });
    if (data.foreignPartner !== undefined)
      checks.push({ field: 'foreignPartner', value: data.foreignPartner, list: settings.foreignPartners });
  }

  if (data.type === 'multilateral') {
    if (data.implementationPartner !== undefined)
      checks.push({ field: 'implementationPartner', value: data.implementationPartner, list: settings.implementationPartners });
    if (data.financialPartner !== undefined)
      checks.push({ field: 'financialPartner', value: data.financialPartner, list: settings.financialPartners });
    if (data.projectManager !== undefined)
      checks.push({ field: 'projectManager', value: data.projectManager, list: settings.projectManagers });
    if (data.contactName !== undefined)
      checks.push({ field: 'contactName', value: data.contactName, list: settings.contactNames });
    if (data.responsibleDepartment !== undefined)
      checks.push({ field: 'responsibleDepartment', value: data.responsibleDepartment, list: settings.responsibleDepartments });
    if (data.email !== undefined)
      checks.push({ field: 'email', value: data.email, list: settings.multilateralEmails });
  }

  for (const { field, value, list } of checks) {
    if (!value) continue;
    // Les listes vides sont autorisées (référentiel non encore alimenté)
    if (list.length === 0) continue;
    const canonical = toCanonicalKey(value);
    const found = list.some((item) => toCanonicalKey(item) === canonical);
    if (!found) {
      throw new Error(
        `La valeur "${value}" du champ "${field}" n'existe pas dans le référentiel. Ajoutez-la via le formulaire avant d'enregistrer.`
      );
    }
  }
}

const projectInclude = {
  activities: { orderBy: { activityIndex: 'asc' as const } },
  materials: true,
};

export class ProjectService {
  async createProject(data: unknown, userId: string) {
    return prisma.$transaction(async (tx) => {
      const validated = CreateProjectSchema.parse(data);
      await assertPartnerFieldsInReferential(validated);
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

      assertCanModifyProject(existing, userId, isAdmin);

      const validated = UpdateProjectSchema.parse(data);
      await assertPartnerFieldsInReferential(validated);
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
      assertCanModifyProject(existing, userId, isAdmin);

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
