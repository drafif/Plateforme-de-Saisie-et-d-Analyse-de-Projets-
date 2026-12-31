import { Router } from 'express';
import { withCrudLimiter } from '../middleware/rateLimiting';
import { presentActivity } from '../utils/activityBeneficiaries';
import { ActivityService } from '../services/activityService';

const router = Router({ mergeParams: true });
const activityService = new ActivityService();

function projectIdFromParams(params: Record<string, string | undefined>): string {
  const id = params.id;
  if (!id) {
    throw new Error('Identifiant projet manquant');
  }
  return id;
}

router.get('/', async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    const activities = await activityService.listByProject(
      projectId,
      req.user!.userId,
      isAdmin
    );
    res.json({ data: activities.map(presentActivity), total: activities.length });
  } catch (error) {
    next(error);
  }
});

router.post('/', withCrudLimiter, async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    const activity = await activityService.createActivity(
      projectId,
      req.body,
      req.user!.userId,
      isAdmin
    );
    res.status(201).json(presentActivity(activity));
  } catch (error) {
    next(error);
  }
});

router.put('/:activityId', withCrudLimiter, async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    const activity = await activityService.updateActivity(
      projectId,
      req.params.activityId,
      req.body,
      req.user!.userId,
      isAdmin
    );
    res.json(presentActivity(activity));
  } catch (error) {
    next(error);
  }
});

router.delete('/:activityId', async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    await activityService.deleteActivity(
      projectId,
      req.params.activityId,
      req.user!.userId,
      isAdmin
    );
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
