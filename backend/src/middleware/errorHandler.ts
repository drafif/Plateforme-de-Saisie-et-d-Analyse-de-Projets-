import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation échouée',
      details: err.flatten(),
    });
    return;
  }

  if (err instanceof Error) {
    let message = err.message;
    if (message.includes('adminSettings.update') || message.includes('adminSettings.create')) {
      message =
        'Enregistrement des paramètres admin impossible. Redémarrez le serveur API après avoir exécuté dans le dossier backend : npx prisma migrate deploy && npx prisma generate';
    }
    if (message.includes('CORS policy')) {
      res.status(403).json({ error: message });
      return;
    }
    if (message === 'Non autorisé' || message.includes('Accès refusé')) {
      res.status(403).json({ error: message });
      return;
    }
    if (message.includes('non trouvé') || message.includes('introuvable')) {
      res.status(404).json({ error: message });
      return;
    }
    if (
      message.includes('Identifiants invalides') ||
      message.includes('Token') ||
      message.includes('invalide') ||
      message.includes('révoqué')
    ) {
      res.status(401).json({ error: message });
      return;
    }
    res.status(400).json({ error: message });
    return;
  }

  res.status(500).json({ error: 'Erreur interne du serveur' });
}
