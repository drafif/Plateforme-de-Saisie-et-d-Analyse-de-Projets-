import { Router } from 'express';
import { withCrudLimiter } from '../middleware/rateLimiting';
import { MaterialService } from '../services/materialService';

const router = Router({ mergeParams: true });
const materialService = new MaterialService();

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
    const materials = await materialService.listByProject(
      projectId,
      req.user!.userId,
      isAdmin
    );
    res.json({ data: materials, total: materials.length });
  } catch (error) {
    next(error);
  }
});

router.post('/', withCrudLimiter, async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    const material = await materialService.createMaterial(
      projectId,
      req.body,
      req.user!.userId,
      isAdmin
    );
    res.status(201).json(material);
  } catch (error) {
    next(error);
  }
});

router.put('/:materialId', withCrudLimiter, async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    const material = await materialService.updateMaterial(
      projectId,
      req.params.materialId,
      req.body,
      req.user!.userId,
      isAdmin
    );
    res.json(material);
  } catch (error) {
    next(error);
  }
});

router.delete('/:materialId', async (req, res, next) => {
  try {
    const projectId = projectIdFromParams(req.params);
    const isAdmin = req.user!.profile === 'admin';
    await materialService.deleteMaterial(
      projectId,
      req.params.materialId,
      req.user!.userId,
      isAdmin
    );
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
