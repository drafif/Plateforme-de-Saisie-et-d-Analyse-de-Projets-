import { Router } from 'express';
import { prisma } from '../config/database';
import { authenticateToken } from '../middleware/auth';
import { ClientExportAuditSchema, ListAuditLogsQuerySchema } from '../schemas/auditLogSchemas';
import { AuditService } from '../services/auditService';

const router = Router();
const auditService = new AuditService();

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    const query = ListAuditLogsQuerySchema.parse(req.query);
    res.json(await auditService.listAuditLogs(isAdmin, req.user!.userId, query));
  } catch (error) {
    next(error);
  }
});

/** Journalise un export PDF/CSV déclenché côté client (impression navigateur). */
router.post('/export-events', authenticateToken, async (req, res, next) => {
  try {
    const body = ClientExportAuditSchema.parse(req.body);

    if (body.projectId) {
      const project = await prisma.project.findUnique({
        where: { id: body.projectId },
        select: { id: true },
      });
      if (!project) {
        res.status(404).json({ error: 'Projet non trouvé' });
        return;
      }
    }

    await auditService.logAction(
      req.user!.userId,
      'exportation',
      body.projectId,
      body.projectLabel,
      body.description
    );

    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
