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

const auditService = new AuditService();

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
      
      if (!project) {
        throw new Error('Projet non trouvé');
      }

      const validated = CreateMaterialSchema.parse(data);
      const material = await tx.material.create({
        data: {
          projectId,
          reference: validated.reference,
          label: validated.label,
          quantity: validated.quantity,
          price: validated.price,
        },
      });

      await auditService.logAction(
        userId,
        'creation',
        projectId,
        project.name,
        `Matériel créé: ${material.label}`,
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
      
      if (!project) {
        throw new Error('Projet non trouvé');
      }

      const existing = await tx.material.findFirst({
        where: { id: materialId, projectId },
      });
      if (!existing) {
        throw new Error('Matériel non trouvé');
      }

      const validated = UpdateMaterialSchema.parse(data);

      if (!materialUpdateHasChanges(existing, validated)) {
        return existing;
      }

      const material = await tx.material.update({
        where: { id: materialId },
        data: {
          ...(validated.reference !== undefined
            ? { reference: validated.reference }
            : {}),
          ...(validated.label !== undefined ? { label: validated.label } : {}),
          ...(validated.quantity !== undefined
            ? { quantity: validated.quantity }
            : {}),
          ...(validated.price !== undefined ? { price: validated.price } : {}),
        },
      });

      await auditService.logAction(
        userId,
        'modification',
        projectId,
        getProjectLabel(project),
        describeMaterialModification(existing, validated),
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
      
      if (!project) {
        throw new Error('Projet non trouvé');
      }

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
