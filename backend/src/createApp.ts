import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { corsConfig } from './config/cors';
import { prisma } from './config/database';
import { authenticateToken } from './middleware/auth';
import { initRateLimiters, withApiLimiter } from './middleware/rateLimiting';
import { registerApiRoutes } from './routes';

export function createApp(): express.Express {
  initRateLimiters();

  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors(corsConfig));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'plateforme-projets-api',
    });
  });

  app.get('/api/me', authenticateToken, async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: {
          id: true,
          lastName: true,
          firstName: true,
          position: true,
          profile: true,
          email: true,
          active: true,
        },
      });

      if (!user || !user.active) {
        res.status(401).json({ error: 'Utilisateur inactif ou introuvable' });
        return;
      }

      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api', withApiLimiter);
  registerApiRoutes(app);

  return app;
}
