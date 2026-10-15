import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { AuditService } from '../services/auditService';

const router = Router();
const auditService = new AuditService();

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    const logs = await auditService.listAuditLogs(isAdmin, req.user!.userId);
    res.json({ data: logs, total: logs.length });
  } catch (error) {
    next(error);
  }
});

export default router;
