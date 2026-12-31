import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireProjectOwner } from '../middleware/authorization';
import { withCrudLimiter, withExportLimiter } from '../middleware/rateLimiting';
import { ProjectService } from '../services/projectService';
import {
  buildProjectPdfExportDescription,
  getProjectLabel,
} from '../utils/projectAuditLabels';
import { presentProject } from '../utils/activityBeneficiaries';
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
    res.json({ data: projects.map(presentProject), total: projects.length });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateToken, withCrudLimiter, async (req, res, next) => {
  try {
    const userProfile = req.user!.profile;
    const result = await projectService.createProject(
      req.body,
      req.user!.userId,
      userProfile
    );
    if ('__approvalRequired' in result) {
      res.status(202).json({ message: 'Demande de création soumise en attente de validation' });
      return;
    }
    res.status(201).json(presentProject(result));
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
      res.json(presentProject(project));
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
      const userProfile = req.user!.profile;
      const isAdmin = userProfile === 'admin';
      const result = await projectService.updateProject(
        req.params.id,
        req.body,
        req.user!.userId,
        isAdmin,
        userProfile
      );
      if (result && '__approvalRequired' in result) {
        res.status(202).json({ message: 'Demande de modification soumise en attente de validation' });
        return;
      }
      res.json(presentProject(result));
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
      const userProfile = req.user!.profile;
      const isAdmin = userProfile === 'admin';
      const result = await projectService.deleteProject(
        req.params.id,
        req.user!.userId,
        isAdmin,
        userProfile
      );
      if (result && '__approvalRequired' in result) {
        res.status(202).json({ message: 'Demande de suppression soumise en attente de validation' });
        return;
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

export default router;
