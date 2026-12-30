import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

const PRISMA_ERRORS = [
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientUnknownRequestError,
  Prisma.PrismaClientValidationError,
  Prisma.PrismaClientInitializationError,
  Prisma.PrismaClientRustPanicError,
];

function isPrismaError(err: unknown): boolean {
  return PRISMA_ERRORS.some((ErrorClass) => err instanceof ErrorClass);
}

export function errorHandler(
  err: unknown,
  req: Request,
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

  // Le message Prisma expose chemins, code et requête : journal serveur uniquement.
  if (isPrismaError(err)) {
    console.error(`Erreur Prisma sur ${req.method} ${req.path}:`, err);
    res.status(500).json({ error: 'Erreur interne du serveur' });
    return;
  }

  if (err instanceof Error) {
    const message = err.message;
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
