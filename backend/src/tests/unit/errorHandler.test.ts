import { z } from 'zod';
import { errorHandler } from '../../middleware/errorHandler';
import {
  createNextSpy,
  createRequest,
  createResponseSpy,
  type ResponseSpy,
} from './helpers/httpMocks';

function handle(err: unknown): ResponseSpy {
  const spy = createResponseSpy();
  errorHandler(err, createRequest(), spy.res, createNextSpy());
  return spy;
}

describe('errorHandler — erreurs de validation', () => {
  test('traduit une ZodError en 400 avec le détail des champs', () => {
    const result = z.object({ name: z.string() }).safeParse({ name: 42 });
    if (result.success) {
      throw new Error('Le parsing aurait dû échouer');
    }

    const spy = handle(result.error);

    expect(spy.status).toHaveBeenCalledWith(400);
    expect(spy.json).toHaveBeenCalledWith({
      error: 'Validation échouée',
      details: result.error.flatten(),
    });
  });
});

describe('errorHandler — erreurs d’autorisation (403)', () => {
  test.each([
    'CORS policy: Origin https://evil.test non autorisée',
    'Non autorisé',
    'Accès refusé - Admin uniquement',
    'Accès refusé - Pas le propriétaire',
  ])('renvoie 403 pour « %s »', (message) => {
    const spy = handle(new Error(message));

    expect(spy.status).toHaveBeenCalledWith(403);
    expect(spy.json).toHaveBeenCalledWith({ error: message });
  });
});

describe('errorHandler — ressources absentes (404)', () => {
  test.each([
    'Projet non trouvé',
    'Activité non trouvée',
    'Matériel non trouvé',
    'Utilisateur introuvable',
  ])('renvoie 404 pour « %s »', (message) => {
    const spy = handle(new Error(message));

    expect(spy.status).toHaveBeenCalledWith(404);
    expect(spy.json).toHaveBeenCalledWith({ error: message });
  });

  test('régression : « introuvable » doit être traité comme 404 et non comme 400', () => {
    const spy = handle(new Error('Utilisateur introuvable'));

    expect(spy.status).not.toHaveBeenCalledWith(400);
    expect(spy.status).toHaveBeenCalledWith(404);
  });
});

describe('errorHandler — erreurs d’authentification (401)', () => {
  test.each([
    'Identifiants invalides',
    'Refresh token invalide',
    'Token révoqué',
    'Utilisateur invalide',
  ])('renvoie 401 pour « %s »', (message) => {
    const spy = handle(new Error(message));

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: message });
  });
});

describe('errorHandler — repli', () => {
  test.each([
    'Le type de projet ne peut pas être modifié',
    'startDate et endDate doivent être fournis ensemble',
    'Date fin doit être après date début',
    'Vous ne pouvez pas supprimer votre propre compte',
  ])('renvoie 400 pour l’erreur métier « %s »', (message) => {
    const spy = handle(new Error(message));

    expect(spy.status).toHaveBeenCalledWith(400);
    expect(spy.json).toHaveBeenCalledWith({ error: message });
  });

  test('renvoie 500 générique pour une valeur rejetée non-Error', () => {
    const spy = handle('boom');

    expect(spy.status).toHaveBeenCalledWith(500);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Erreur interne du serveur' });
  });

  test('renvoie 500 générique pour null', () => {
    const spy = handle(null);

    expect(spy.status).toHaveBeenCalledWith(500);
  });

  test('traite une sous-classe d’Error comme une Error', () => {
    class DomainError extends Error {}

    const spy = handle(new DomainError('Projet non trouvé'));

    expect(spy.status).toHaveBeenCalledWith(404);
  });

  test('ne répond qu’une seule fois', () => {
    const spy = handle(new Error('Non autorisé'));

    expect(spy.status).toHaveBeenCalledTimes(1);
    expect(spy.json).toHaveBeenCalledTimes(1);
  });
});
