import type { ApprovalActionType, ApprovalStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import {
  ApproveRequestSchema,
  RejectRequestSchema,
  ResubmitRequestSchema,
} from '../schemas/approvalRequestSchemas';
import { AuditService } from './auditService';
import { ProjectService } from './projectService';
import { generateNextDisplayCode } from '../utils/projectDisplayCode';
import { mapCreateProjectToDb, mapUpdateProjectToDb, applyProjectDateUpdate } from './projectMapper';
import {
  CreateProjectSchema,
  ProjectEntitiesPayloadSchema,
  UpdateProjectSchema,
} from '../schemas/projectSchemas';

const auditService = new AuditService();
const projectService = new ProjectService();

const requestInclude = {
  requester: { select: { id: true, firstName: true, lastName: true, email: true } },
  reviewer: { select: { id: true, firstName: true, lastName: true, email: true } },
  project: { select: { id: true, displayCode: true, name: true } },
} as const;

export class ApprovalRequestService {
  async listRequests(userId: string, isAdmin: boolean, status?: ApprovalStatus) {
    const where: Prisma.ProjectApprovalRequestWhereInput = {};
    if (!isAdmin) {
      where.requestedBy = userId;
    }
    if (status) {
      where.status = status;
    }
    return prisma.projectApprovalRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPendingCount(): Promise<number> {
    return prisma.projectApprovalRequest.count({ where: { status: 'PENDING' } });
  }

  async approveRequest(requestId: string, reviewerId: string, body: unknown) {
    const { overrides } = ApproveRequestSchema.parse(body);

    return prisma.$transaction(async (tx) => {
      const req = await tx.projectApprovalRequest.findUnique({
        where: { id: requestId },
      });
      if (!req) throw new Error('Demande introuvable');
      if (req.status !== 'PENDING') throw new Error('Demande déjà traitée');

      const payload = req.payload as Record<string, unknown>;
      const mergedPayload = overrides ? { ...payload, ...overrides } : payload;

      let projectId: string | null = req.projectId;
      let projectName: string = req.projectName;

      if (req.actionType === 'CREATE') {
        const validated = CreateProjectSchema.parse(mergedPayload);
        const displayCode = await generateNextDisplayCode(validated.type, tx);
        const project = await tx.project.create({
          data: {
            ...mapCreateProjectToDb(validated, req.requestedBy),
            displayCode,
          },
        });
        projectId = project.id;
        projectName = project.name;

        const { activities, materials } = ProjectEntitiesPayloadSchema.parse(mergedPayload);

        for (const [index, activity] of activities.entries()) {
          await tx.activity.create({
            data: {
              projectId: project.id,
              activityIndex: index + 1,
              label: activity.label,
              status: activity.status,
              beneficiaries: activity.beneficiaries,
              result: activity.result,
              startDate: new Date(activity.startDate),
              endDate: new Date(activity.endDate),
            },
          });
        }

        for (const material of materials) {
          await tx.material.create({ data: { projectId: project.id, ...material } });
        }
      } else if (req.actionType === 'UPDATE') {
        if (!req.projectId) throw new Error('projectId manquant pour UPDATE');
        const existing = await tx.project.findUnique({ where: { id: req.projectId } });
        if (!existing) throw new Error('Projet non trouvé');

        // Les corrections admin portent sur proposedValues, pas sur la racine du payload
        const proposedValues = {
          ...((payload.proposedValues ?? payload) as Record<string, unknown>),
          ...(overrides ?? {}),
        };
        const validated = UpdateProjectSchema.parse({ ...proposedValues, type: existing.type });
        let updateData = mapUpdateProjectToDb(validated, existing.type);

        if (validated.startDate && validated.endDate) {
          updateData = applyProjectDateUpdate(updateData, validated.startDate, validated.endDate);
        }

        const updated = await tx.project.update({
          where: { id: req.projectId },
          data: updateData,
        });
        projectName = updated.name;
      } else if (req.actionType === 'DELETE') {
        if (!req.projectId) throw new Error('projectId manquant pour DELETE');
        const existing = await tx.project.findUnique({ where: { id: req.projectId } });
        if (!existing) throw new Error('Projet non trouvé');
        projectName = existing.name;
        await tx.project.delete({ where: { id: req.projectId } });
        projectId = req.projectId;
      }

      await tx.projectApprovalRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
        },
      });

      const actionLabel: Record<ApprovalActionType, string> = {
        CREATE: 'création',
        UPDATE: 'modification',
        DELETE: 'suppression',
      };
      await auditService.logAction(
        reviewerId,
        req.actionType === 'DELETE' ? 'suppression' : req.actionType === 'CREATE' ? 'creation' : 'modification',
        projectId,
        projectName,
        `Demande de ${actionLabel[req.actionType]} approuvée pour le projet "${projectName}"`,
        tx
      );
    });
  }

  async rejectRequest(requestId: string, reviewerId: string, body: unknown) {
    const { globalNote, fieldNotes } = RejectRequestSchema.parse(body);

    return prisma.$transaction(async (tx) => {
      const req = await tx.projectApprovalRequest.findUnique({ where: { id: requestId } });
      if (!req) throw new Error('Demande introuvable');
      if (req.status !== 'PENDING') throw new Error('Demande déjà traitée');

      await tx.projectApprovalRequest.update({
        where: { id: requestId },
        data: {
          status: 'REJECTED',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          reviewNotes: { globalNote, fieldNotes: fieldNotes ?? {} },
        },
      });

      await auditService.logAction(
        reviewerId,
        'modification',
        req.projectId,
        req.projectName,
        `Demande de ${req.actionType.toLowerCase()} rejetée pour le projet "${req.projectName}" — ${globalNote}`,
        tx
      );
    });
  }

  async resubmitRequest(requestId: string, userId: string, body: unknown) {
    const { payload } = ResubmitRequestSchema.parse(body);

    const req = await prisma.projectApprovalRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new Error('Demande introuvable');
    if (req.requestedBy !== userId) throw new Error('Non autorisé');
    if (req.status !== 'REJECTED') throw new Error('Seules les demandes rejetées peuvent être re-soumises');
    if (req.actionType === 'DELETE') throw new Error('Une demande de suppression ne peut pas être re-soumise');

    return prisma.projectApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: 'PENDING',
        reviewedBy: null,
        reviewedAt: null,
        reviewNotes: Prisma.JsonNull,
        payload: payload as Prisma.InputJsonValue,
      },
      include: requestInclude,
    });
  }

  async cancelRequest(requestId: string, userId: string) {
    const req = await prisma.projectApprovalRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new Error('Demande introuvable');
    if (req.requestedBy !== userId) throw new Error('Non autorisé');
    if (req.status !== 'PENDING') throw new Error('Seules les demandes en attente peuvent être annulées');

    await prisma.projectApprovalRequest.delete({ where: { id: requestId } });
  }
}
