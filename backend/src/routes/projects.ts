import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireProjectOwner } from '../middleware/authorization';
import { withCrudLimiter, withExportLimiter } from '../middleware/rateLimiting';
import { ProjectService } from '../services/projectService';
import {
  buildProjectPdfExportDescription,
  getProjectLabel,
} from '../utils/projectAuditLabels';
import activityRoutes from './activities';
import materialRoutes from './materials';

const router = Router();
const projectService = new ProjectService();

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    const projects = await projectService.getUserProjects(
      req.user!.userId,
      isAdmin
    );
    res.json({ data: projects, total: projects.length });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateToken, withCrudLimiter, async (req, res, next) => {
  try {
    const project = await projectService.createProject(
      req.body,
      req.user!.userId
    );
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
});

router.get(
  '/:id/export',
  authenticateToken,
  requireProjectOwner,
  withExportLimiter,
  async (req, res, next) => {
    try {
      const isAdmin = req.user!.profile === 'admin';
      const project = await projectService.getProjectById(
        req.params.id,
        req.user!.userId,
        isAdmin
      );
      const projectLabel = getProjectLabel(project);

      res.json({
        message: 'Export en cours de développement',
        projectLabel,
        description: buildProjectPdfExportDescription(project),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.use(
  '/:id/activities',
  authenticateToken,
  requireProjectOwner,
  activityRoutes
);

router.use(
  '/:id/materials',
  authenticateToken,
  requireProjectOwner,
  materialRoutes
);

router.get(
  '/:id',
  authenticateToken,
  requireProjectOwner,
  async (req, res, next) => {
    try {
      const isAdmin = req.user!.profile === 'admin';
      const project = await projectService.getProjectById(
        req.params.id,
        req.user!.userId,
        isAdmin
      );
      res.json(project);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  '/:id',
  authenticateToken,
  requireProjectOwner,
  withCrudLimiter,
  async (req, res, next) => {
    try {
      const isAdmin = req.user!.profile === 'admin';
      const project = await projectService.updateProject(
        req.params.id,
        req.body,
        req.user!.userId,
        isAdmin
      );
      res.json(project);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  '/:id',
  authenticateToken,
  requireProjectOwner,
  async (req, res, next) => {
    try {
      const isAdmin = req.user!.profile === 'admin';
      await projectService.deleteProject(
        req.params.id,
        req.user!.userId,
        isAdmin
      );
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

export default router;
