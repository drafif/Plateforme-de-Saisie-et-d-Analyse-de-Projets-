import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorization';
import { withCrudLimiter } from '../middleware/rateLimiting';
import { UserService } from '../services/userService';

const router = Router();
const userService = new UserService();

router.get('/', authenticateToken, requireAdmin, async (_req, res, next) => {
  try {
    const users = await userService.listUsers();
    res.json({ data: users, total: users.length });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateToken, requireAdmin, withCrudLimiter, async (req, res, next) => {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticateToken, requireAdmin, withCrudLimiter, async (req, res, next) => {
  try {
    const user = await userService.updateUser(
      req.params.id,
      req.body,
      req.user!.userId
    );
    res.json(user);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    await userService.deleteUser(req.params.id, req.user!.userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
