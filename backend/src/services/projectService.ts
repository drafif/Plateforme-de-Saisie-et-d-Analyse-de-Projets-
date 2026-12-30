import { prisma } from '../config/database';
import {
  CreateProjectSchema,
  ProjectEntitiesPayloadSchema,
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
import type { Prisma } from '@prisma/client';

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

/**
 * Vérifie que les valeurs des 8 champs référentiels existent dans AdminSettings (Option B strict).
 * En modification, une valeur identique à celle déjà en base (`existing`) n'est pas recontrôlée.
 */
async function assertPartnerFieldsInReferential(
  data: ReturnType<typeof CreateProjectSchema.parse> | ReturnType<typeof UpdateProjectSchema.parse>,
  existing?: object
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
    const column = field === 'email' ? 'emailMultilateral' : field;
    const current = (existing as Record<string, unknown> | undefined)?.[column];
    if (typeof current === 'string' && toCanonicalKey(current) === canonical) continue;
    const found = list.some((item) => toCanonicalKey(item) === canonical);
    if (!found) {
      throw new Error(
        `La valeur "${value}" du champ "${field}" n'existe pas dans le référentiel. Ajoutez-la via le formulaire avant d'enregistrer.`
      );
    }
  }
}

// 10 champs sensibles nécessitant validation admin
const SENSITIVE_BILATERAL = ['name', 'budgetTND', 'budgetDevise', 'acronym', 'description'] as const;
const SENSITIVE_MULTILATERAL = ['name', 'budgetTND', 'budgetDevise', 'acronym', 'programName', 'summary', 'objective', 'results'] as const;

type ProjectRow = {
  name: string;
  budgetTND: unknown;
  budgetDevise: unknown;
  type: string;
  acronym?: string | null;
  description?: string | null;
  acronymMultilateral?: string | null;
  programName?: string | null;
  summary?: string | null;
  objective?: string | null;
  results?: unknown;
};

/** Valeur en base d'un champ sensible, désigné par son nom API (Decimal → number). */
function getExistingSensitiveValue(existing: ProjectRow, field: string): unknown {
  const column = field === 'acronym' && existing.type === 'multilateral' ? 'acronymMultilateral' : field;
  const value = (existing as Record<string, unknown>)[column] ?? null;
  const isBudget = field === 'budgetTND' || field === 'budgetDevise';
  return isBudget && value !== null ? Number(value) : value;
}

/** Une chaîne vide équivaut à une valeur absente. */
function toComparable(value: unknown): string {
  return JSON.stringify(value === '' ? null : (value ?? null));
}

function hasSensitiveChanges(existing: ProjectRow, incoming: Record<string, unknown>): boolean {
  const fields = existing.type === 'bilateral' ? SENSITIVE_BILATERAL : SENSITIVE_MULTILATERAL;

  for (const field of fields) {
    if (!(field in incoming)) continue;
    if (toComparable(incoming[field]) !== toComparable(getExistingSensitiveValue(existing, field))) {
      return true;
    }
  }
  return false;
}

/** Extrait les valeurs actuelles et proposées pour les 10 champs sensibles. */
function extractSensitiveValues(existing: ProjectRow, incoming: Record<string, unknown>) {
  const fields = existing.type === 'bilateral' ? SENSITIVE_BILATERAL : SENSITIVE_MULTILATERAL;
  const previousValues: Record<string, unknown> = {};
  const proposedValues: Record<string, unknown> = {};
  for (const field of fields) {
    if (field in incoming) {
      previousValues[field] = getExistingSensitiveValue(existing, field);
      proposedValues[field] = incoming[field] ?? null;
    }
  }
  return { previousValues, proposedValues };
}

/** Construit l'objet updateData contenant uniquement les 23 champs directs */
function buildDirectFieldsUpdate(
  validated: ReturnType<typeof UpdateProjectSchema.parse>,
  existingType: 'bilateral' | 'multilateral'
): Prisma.ProjectUpdateInput {
  const data: Prisma.ProjectUpdateInput = {};

  // Champs directs communs
  if (validated.budgetCurrencySymbol !== undefined) data.budgetCurrencySymbol = validated.budgetCurrencySymbol;

  if (validated.type === 'bilateral') {
    if (validated.projectType !== undefined) data.projectTypeBilateral = validated.projectType;
    if (validated.continent !== undefined) data.continent = validated.continent;
    if (validated.country !== undefined) data.country = validated.country;
    if (validated.tunisianPartner !== undefined) data.tunisianPartner = validated.tunisianPartner;
    if (validated.foreignPartner !== undefined) data.foreignPartner = validated.foreignPartner;
    if (validated.domains !== undefined) data.domainsBilateral = validated.domains;
  } else {
    if (validated.localizationType !== undefined) data.localizationType = validated.localizationType;
    if (validated.governorate !== undefined) data.governorate = validated.governorate;
    if (validated.delegation !== undefined) data.delegation = validated.delegation;
    if (validated.municipality !== undefined) data.municipality = validated.municipality;
    if (validated.implementationPartner !== undefined) data.implementationPartner = validated.implementationPartner;
    if (validated.financialPartner !== undefined) data.financialPartner = validated.financialPartner;
    if (validated.projectManager !== undefined) data.projectManager = validated.projectManager;
    if (validated.contactName !== undefined) data.contactName = validated.contactName;
    if (validated.responsibleDepartment !== undefined) data.responsibleDepartment = validated.responsibleDepartment;
    if (validated.email !== undefined) data.emailMultilateral = validated.email;
    if (validated.projectType !== undefined) data.projectTypeMultilateral = validated.projectType;
    if (validated.targetGroups !== undefined) data.targetGroups = validated.targetGroups;
    if (validated.completionPercentage !== undefined) data.completionPercentage = validated.completionPercentage;
  }

  return data;
}

const projectInclude = {
  activities: { orderBy: { activityIndex: 'asc' as const } },
  materials: true,
};

export class ProjectService {
  async createProject(data: unknown, userId: string, userProfile: 'admin' | 'user' = 'admin') {
    // UC3 — Interception CREATE pour profil user
    if (userProfile === 'user') {
      const validated = CreateProjectSchema.parse(data);
      ProjectEntitiesPayloadSchema.parse(data);
      await assertPartnerFieldsInReferential(validated);

      await prisma.projectApprovalRequest.create({
        data: {
          actionType: 'CREATE',
          status: 'PENDING',
          projectName: validated.name,
          projectType: validated.type,
          requestedBy: userId,
          payload: data as Prisma.InputJsonValue,
        },
      });

      return { __approvalRequired: true as const, status: 202 };
    }

    // Admin : comportement direct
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
    isAdmin: boolean,
    userProfile: 'admin' | 'user' = 'admin'
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.project.findUnique({
        where: { id: projectId },
        include: { activities: true, materials: true },
      });

      if (!existing) throw new Error('Projet non trouvé');

      const validated = UpdateProjectSchema.parse(data);
      await assertPartnerFieldsInReferential(validated, existing);

      // UC2 — Interception UPDATE pour profil user
      if (userProfile === 'user') {
        const rawData = data as Record<string, unknown>;
        const sensChanged = hasSensitiveChanges(existing, rawData);

        if (!sensChanged) {
          // Aucun champ sensible modifié : appliquer normalement
          let updateData = mapUpdateProjectToDb(validated, existing.type);
          if (validated.startDate && validated.endDate) {
            updateData = applyProjectDateUpdate(updateData, validated.startDate, validated.endDate);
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
        }

        // Champs sensibles modifiés : appliquer les 23 directs + créer demande PENDING
        let directData = buildDirectFieldsUpdate(validated, existing.type);
        if (validated.startDate && validated.endDate) {
          directData = applyProjectDateUpdate(directData, validated.startDate, validated.endDate);
        }

        // Appliquer les champs directs si non vides
        if (Object.keys(directData).length > 0) {
          await tx.project.update({
            where: { id: projectId },
            data: directData,
          });
        }

        const { previousValues, proposedValues } = extractSensitiveValues(existing, rawData);

        // Fusion avec demande PENDING existante si elle existe
        const existingPending = await tx.projectApprovalRequest.findFirst({
          where: { projectId, actionType: 'UPDATE', status: 'PENDING' },
        });

        if (existingPending) {
          const existingPayload = existingPending.payload as Record<string, unknown>;
          await tx.projectApprovalRequest.update({
            where: { id: existingPending.id },
            data: {
              payload: {
                previousValues: existingPayload.previousValues,
                proposedValues: { ...(existingPayload.proposedValues as Record<string, unknown>), ...proposedValues },
              } as Prisma.InputJsonValue,
              projectName: existing.name,
              updatedAt: new Date(),
            },
          });
        } else {
          await tx.projectApprovalRequest.create({
            data: {
              actionType: 'UPDATE',
              status: 'PENDING',
              projectId,
              projectDisplayCode: existing.displayCode,
              projectName: existing.name,
              projectType: existing.type,
              requestedBy: userId,
              payload: { previousValues, proposedValues } as Prisma.InputJsonValue,
            },
          });
        }

        return { __approvalRequired: true as const, status: 202 };
      }

      // Admin : comportement direct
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

  async deleteProject(projectId: string, userId: string, isAdmin: boolean, userProfile: 'admin' | 'user' = 'admin') {
    // UC1 — Interception DELETE pour profil user
    if (userProfile === 'user') {
      const existing = await prisma.project.findUnique({
        where: { id: projectId },
        include: { _count: { select: { activities: true, materials: true } } },
      });
      if (!existing) throw new Error('Projet non trouvé');

      const duplicatePending = await prisma.projectApprovalRequest.findFirst({
        where: { projectId, actionType: 'DELETE', status: 'PENDING' },
      });
      if (duplicatePending) {
        throw new Error('Une demande de suppression est déjà en attente pour ce projet');
      }

      await prisma.projectApprovalRequest.create({
        data: {
          actionType: 'DELETE',
          status: 'PENDING',
          projectId,
          projectDisplayCode: existing.displayCode,
          projectName: existing.name,
          projectType: existing.type,
          requestedBy: userId,
          payload: {
            projectId,
            projectName: existing.name,
            projectDisplayCode: existing.displayCode,
            projectType: existing.type,
            activitiesCount: existing._count.activities,
            materialsCount: existing._count.materials,
          } as Prisma.InputJsonValue,
        },
      });

      return { __approvalRequired: true as const, status: 202 };
    }

    // Admin : comportement direct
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
