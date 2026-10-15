import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { AuthService, type TokenPayload } from '../services/authService';

const authService = new AuthService();

export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : undefined;

    if (!token) {
      res.status(401).json({ error: 'Token manquant' });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;

    if (await authService.isTokenBlacklisted(token)) {
      res.status(401).json({ error: 'Token révoqué' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, active: true },
    });

    if (!user || !user.active) {
      res.status(401).json({ error: 'Utilisateur inactif' });
      return;
    }

    req.user = decoded;
    req.token = token;
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide' });
  }
}
