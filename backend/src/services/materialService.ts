import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import {
  CreateMaterialSchema,
  UpdateMaterialSchema,
} from '../schemas/materialSchemas';
import {
  describeMaterialModification,
  materialUpdateHasChanges,
} from '../utils/entityAuditDescriptions';
import { getProjectLabel } from '../utils/projectAuditLabels';
import { AuditService } from './auditService';
import { assertCanModifyProject } from './projectAccess';

const auditService = new AuditService();

function toCanonicalKey(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function toTitleCase(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

async function ensureBeneficiaryInReferential(
  tx: Prisma.TransactionClient,
  beneficiary: string
): Promise<void> {
  const settings = await tx.adminSettings.findFirst({ orderBy: { updatedAt: 'desc' } });
  if (!settings) return;

  const current: string[] = Array.isArray(settings.materialBeneficiaries)
    ? (settings.materialBeneficiaries as string[])
    : [];

  const canonicalNew = toCanonicalKey(beneficiary);
  const alreadyExists = current.some((v) => toCanonicalKey(v) === canonicalNew);
  if (alreadyExists) return;

  const updated = [...current, beneficiary];
  await tx.adminSettings.update({
    where: { id: settings.id },
    data: { materialBeneficiaries: updated as unknown as Prisma.InputJsonValue },
  });
}

export class MaterialService {
  async listByProject(projectId: string, userId: string, isAdmin: boolean) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    
    if (!project) {
      throw new Error('Projet non trouvé');
    }

    return prisma.material.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createMaterial(
    projectId: string,
    data: unknown,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      assertCanModifyProject(project, userId, isAdmin);

      const validated = CreateMaterialSchema.parse(data);
      const beneficiary = toTitleCase(validated.beneficiary);

      await ensureBeneficiaryInReferential(tx, beneficiary);

      const material = await tx.material.create({
        data: {
          projectId,
          reference: validated.reference,
          label: validated.label,
          quantity: validated.quantity,
          price: validated.price,
          beneficiary,
        },
      });

      await auditService.logAction(
        userId,
        'creation',
        projectId,
        project.name,
        `Matériel créé: ${material.label} (bénéficiaire: ${material.beneficiary})`,
        tx
      );

      return material;
    });
  }

  async updateMaterial(
    projectId: string,
    materialId: string,
    data: unknown,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      assertCanModifyProject(project, userId, isAdmin);

      const existing = await tx.material.findFirst({
        where: { id: materialId, projectId },
      });
      if (!existing) {
        throw new Error('Matériel non trouvé');
      }

      const validated = UpdateMaterialSchema.parse(data);
      const normalizedBeneficiary =
        validated.beneficiary !== undefined ? toTitleCase(validated.beneficiary) : undefined;
      const patchedValidated = normalizedBeneficiary !== undefined
        ? { ...validated, beneficiary: normalizedBeneficiary }
        : validated;

      if (!materialUpdateHasChanges(existing, patchedValidated)) {
        return existing;
      }

      if (normalizedBeneficiary !== undefined) {
        await ensureBeneficiaryInReferential(tx, normalizedBeneficiary);
      }

      const material = await tx.material.update({
        where: { id: materialId },
        data: {
          ...(patchedValidated.reference !== undefined
            ? { reference: patchedValidated.reference }
            : {}),
          ...(patchedValidated.label !== undefined ? { label: patchedValidated.label } : {}),
          ...(patchedValidated.quantity !== undefined
            ? { quantity: patchedValidated.quantity }
            : {}),
          ...(patchedValidated.price !== undefined ? { price: patchedValidated.price } : {}),
          ...(normalizedBeneficiary !== undefined ? { beneficiary: normalizedBeneficiary } : {}),
        },
      });

      await auditService.logAction(
        userId,
        'modification',
        projectId,
        getProjectLabel(project),
        describeMaterialModification(existing, patchedValidated),
        tx
      );

      return material;
    });
  }

  async deleteMaterial(
    projectId: string,
    materialId: string,
    userId: string,
    isAdmin: boolean
  ) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      assertCanModifyProject(project, userId, isAdmin);

      const existing = await tx.material.findFirst({
        where: { id: materialId, projectId },
      });
      if (!existing) {
        throw new Error('Matériel non trouvé');
      }

      await tx.material.delete({ where: { id: materialId } });

      await auditService.logAction(
        userId,
        'suppression',
        projectId,
        project.name,
        `Matériel supprimé: ${existing.label}`,
        tx
      );
    });
  }
}
