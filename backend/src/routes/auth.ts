import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { withAuthLimiter } from '../middleware/rateLimiting';
import { AuthService } from '../services/authService';

const router = Router();
const authService = new AuthService();

router.post('/login', withAuthLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: 'Email et mot de passe requis' });
      return;
    }

    const result = await authService.login(email, password);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body as { refreshToken?: string };

    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token requis' });
      return;
    }

    const result = await authService.refreshAccessToken(refreshToken);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/logout', authenticateToken, async (req, res, next) => {
  try {
    const { refreshToken } = req.body as { refreshToken?: string };

    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token requis' });
      return;
    }

    await authService.logout(req.token!, refreshToken, req.user!.userId);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
