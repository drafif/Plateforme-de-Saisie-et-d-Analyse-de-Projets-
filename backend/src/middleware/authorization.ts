import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/database';

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Non authentifié' });
    return;
  }

  if (req.user.profile !== 'admin') {
    res.status(403).json({ error: 'Accès refusé - Admin uniquement' });
    return;
  }

  next();
}

// Middleware simplifié : vérifie uniquement l'authentification et l'existence du projet
// Tous les utilisateurs authentifiés peuvent accéder à tous les projets
export async function requireProjectOwner(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = req.params.id;

    if (!req.user) {
      res.status(401).json({ error: 'Non authentifié' });
      return;
    }

    // Vérifier que le projet existe
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });

    if (!project) {
      res.status(404).json({ error: 'Projet non trouvé' });
      return;
    }

    // Tous les utilisateurs authentifiés peuvent accéder
    next();
  } catch {
    res.status(500).json({ error: 'Erreur de vérification' });
  }
}

export function requireSelfOrAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Non authentifié' });
    return;
  }

  const targetUserId = req.params.userId ?? req.params.id;

  if (!targetUserId) {
    res.status(400).json({ error: 'Identifiant utilisateur manquant' });
    return;
  }

  if (req.user.profile === 'admin') {
    next();
    return;
  }

  if (req.user.userId !== targetUserId) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }

  next();
}
