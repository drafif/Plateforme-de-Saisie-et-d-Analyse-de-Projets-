import {
  requireAdmin,
  requireProjectOwner,
  requireSelfOrAdmin,
} from '../../middleware/authorization';
import {
  createNextSpy,
  createRequest,
  createResponseSpy,
  tokenPayload,
} from './helpers/httpMocks';

const findUnique = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: { project: { findUnique: (...args: unknown[]) => findUnique(...args) } },
}));

describe('requireAdmin', () => {
  test('laisse passer un admin', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireAdmin(
      createRequest({ user: tokenPayload({ profile: 'admin' }) }),
      spy.res,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(spy.status).not.toHaveBeenCalled();
  });

  test('renvoie 403 pour un profil user', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireAdmin(createRequest({ user: tokenPayload() }), spy.res, next);

    expect(spy.status).toHaveBeenCalledWith(403);
    expect(spy.json).toHaveBeenCalledWith({
      error: 'Accès refusé - Admin uniquement',
    });
    expect(next).not.toHaveBeenCalled();
  });

  test('renvoie 401 quand la requête n’est pas authentifiée', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireAdmin(createRequest(), spy.res, next);

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Non authentifié' });
    expect(next).not.toHaveBeenCalled();
  });
});

describe('requireSelfOrAdmin', () => {
  test('laisse passer un utilisateur agissant sur son propre compte', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireSelfOrAdmin(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'u1' } }),
      spy.res,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
  });

  test('laisse passer un admin agissant sur un autre compte', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireSelfOrAdmin(
      createRequest({
        user: tokenPayload({ userId: 'admin', profile: 'admin' }),
        params: { id: 'u2' },
      }),
      spy.res,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
  });

  test('renvoie 403 pour un utilisateur ciblant un autre compte', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireSelfOrAdmin(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'u2' } }),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('renvoie 401 sans utilisateur authentifié', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireSelfOrAdmin(createRequest({ params: { id: 'u1' } }), spy.res, next);

    expect(spy.status).toHaveBeenCalledWith(401);
  });

  test('renvoie 400 quand aucun identifiant cible n’est présent', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireSelfOrAdmin(createRequest({ user: tokenPayload() }), spy.res, next);

    expect(spy.status).toHaveBeenCalledWith(400);
    expect(spy.json).toHaveBeenCalledWith({
      error: 'Identifiant utilisateur manquant',
    });
  });

  test('privilégie params.userId sur params.id', () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    requireSelfOrAdmin(
      createRequest({
        user: tokenPayload({ userId: 'u1' }),
        params: { userId: 'u2', id: 'u1' },
      }),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('requireProjectOwner', () => {
  test('laisse passer le propriétaire du projet', async () => {
    findUnique.mockResolvedValue({ createdBy: 'u1' });
    const next = createNextSpy();
    const spy = createResponseSpy();

    await requireProjectOwner(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'p1' } }),
      spy.res,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(spy.status).not.toHaveBeenCalled();
  });

  test('laisse passer un admin sans interroger la base', async () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    await requireProjectOwner(
      createRequest({
        user: tokenPayload({ userId: 'admin', profile: 'admin' }),
        params: { id: 'p1' },
      }),
      spy.res,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(findUnique).not.toHaveBeenCalled();
  });

  test('renvoie 404 quand le projet n’existe pas', async () => {
    findUnique.mockResolvedValue(null);
    const next = createNextSpy();
    const spy = createResponseSpy();

    await requireProjectOwner(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'p1' } }),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(404);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Projet non trouvé' });
    expect(next).not.toHaveBeenCalled();
  });

  test('renvoie 403 quand le projet appartient à un autre utilisateur', async () => {
    findUnique.mockResolvedValue({ createdBy: 'u2' });
    const next = createNextSpy();
    const spy = createResponseSpy();

    await requireProjectOwner(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'p1' } }),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(403);
    expect(spy.json).toHaveBeenCalledWith({
      error: 'Accès refusé - Pas le propriétaire',
    });
  });

  test('renvoie 401 sans utilisateur authentifié', async () => {
    const next = createNextSpy();
    const spy = createResponseSpy();

    await requireProjectOwner(createRequest({ params: { id: 'p1' } }), spy.res, next);

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(findUnique).not.toHaveBeenCalled();
  });

  test('renvoie 500 si la base est indisponible, sans divulguer l’erreur', async () => {
    findUnique.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'));
    const next = createNextSpy();
    const spy = createResponseSpy();

    await requireProjectOwner(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'p1' } }),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(500);
    expect(spy.json).toHaveBeenCalledWith({
      error: 'Erreur vérification propriété',
    });
  });

  test('ne sélectionne que la colonne createdBy', async () => {
    findUnique.mockResolvedValue({ createdBy: 'u1' });
    const spy = createResponseSpy();

    await requireProjectOwner(
      createRequest({ user: tokenPayload({ userId: 'u1' }), params: { id: 'p1' } }),
      spy.res,
      createNextSpy()
    );

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'p1' },
      select: { createdBy: true },
    });
  });
});
