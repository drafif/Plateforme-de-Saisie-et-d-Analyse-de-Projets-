import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorization';
import { withCrudLimiter } from '../middleware/rateLimiting';
import { AdminSettingsService } from '../services/adminSettingsService';

const router = Router();
const adminSettingsService = new AdminSettingsService();

router.get('/settings', authenticateToken, async (_req, res, next) => {
  try {
    const settings = await adminSettingsService.getSettings();
    res.json(settings);
  } catch (error) {
    next(error);
  }
});

router.put(
  '/settings',
  authenticateToken,
  requireAdmin,
  withCrudLimiter,
  async (req, res, next) => {
    try {
      const settings = await adminSettingsService.updateSettings(
        req.body,
        req.user!.userId
      );
      res.json(settings);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
