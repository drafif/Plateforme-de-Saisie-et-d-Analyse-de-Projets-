import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorization';
import { withCrudLimiter } from '../middleware/rateLimiting';
import { ListRequestsQuerySchema } from '../schemas/approvalRequestSchemas';
import { ApprovalRequestService } from '../services/approvalRequestService';

const router = Router();
const service = new ApprovalRequestService();

// GET /approval-requests — 🔑 JWT (admin: tous; user: ses demandes)
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    const { status } = ListRequestsQuerySchema.parse(req.query);
    const requests = await service.listRequests(req.user!.userId, isAdmin, status);
    res.json({ data: requests, total: requests.length });
  } catch (error) {
    next(error);
  }
});

// GET /approval-requests/pending-count — 👑 admin only
router.get('/pending-count', authenticateToken, requireAdmin, async (_req, res, next) => {
  try {
    const count = await service.getPendingCount();
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

// POST /approval-requests/mark-seen — 🔑 JWT (décisions sur ses propres demandes)
router.post('/mark-seen', authenticateToken, withCrudLimiter, async (req, res, next) => {
  try {
    const count = await service.markDecisionsSeen(req.user!.userId);
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

// POST /approval-requests/:id/approve — 👑 admin only
router.post('/:id/approve', authenticateToken, requireAdmin, withCrudLimiter, async (req, res, next) => {
  try {
    await service.approveRequest(req.params.id, req.user!.userId, req.body);
    res.json({ message: 'Demande approuvée' });
  } catch (error) {
    next(error);
  }
});

// POST /approval-requests/:id/reject — 👑 admin only
router.post('/:id/reject', authenticateToken, requireAdmin, withCrudLimiter, async (req, res, next) => {
  try {
    await service.rejectRequest(req.params.id, req.user!.userId, req.body);
    res.json({ message: 'Demande rejetée' });
  } catch (error) {
    next(error);
  }
});

// PUT /approval-requests/:id/resubmit — 🔑 requestedBy only, REJECTED, CREATE ou UPDATE
router.put('/:id/resubmit', authenticateToken, withCrudLimiter, async (req, res, next) => {
  try {
    const updated = await service.resubmitRequest(req.params.id, req.user!.userId, req.body);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// DELETE /approval-requests/:id — 🔑 requestedBy only, PENDING
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    await service.cancelRequest(req.params.id, req.user!.userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
