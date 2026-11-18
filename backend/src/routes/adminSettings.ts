import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorization';
import { withCrudLimiter } from '../middleware/rateLimiting';
import { AdminSettingsService } from '../services/adminSettingsService';
import { checkValueUsageSchema } from '../schemas/adminSettingsSchemas';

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

router.get(
  '/settings/check-usage',
  authenticateToken,
  requireAdmin,
  async (req, res, next) => {
    try {
      const parsed = checkValueUsageSchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message ?? 'Paramètres invalides' });
        return;
      }
      const count = await adminSettingsService.checkValueUsage(parsed.data.field, parsed.data.value);
      res.json({ count });
    } catch (error) {
      next(error);
    }
  }
);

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
