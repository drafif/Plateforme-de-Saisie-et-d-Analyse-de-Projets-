import jwt from 'jsonwebtoken';
import { authenticateToken } from '../../middleware/auth';
import {
  createNextSpy,
  createRequest,
  createResponseSpy,
  tokenPayload,
} from './helpers/httpMocks';

const JWT_SECRET = 'unit_test_access_secret_0123456789abcdef0123';
const OTHER_SECRET = 'unit_test_other_secret_0123456789abcdef0123';

const findUnique = jest.fn();
const isTokenBlacklisted = jest.fn();

jest.mock('../../config/env', () => ({
  env: { JWT_SECRET: 'unit_test_access_secret_0123456789abcdef0123' },
}));

jest.mock('../../config/database', () => ({
  prisma: { user: { findUnique: (...args: unknown[]) => findUnique(...args) } },
}));

jest.mock('../../services/authService', () => ({
  AuthService: jest.fn().mockImplementation(() => ({
    isTokenBlacklisted: (token: string) => isTokenBlacklisted(token),
  })),
}));

function bearer(token: string) {
  return createRequest({ headers: { authorization: `Bearer ${token}` } });
}

function signAccessToken(overrides = {}, secret = JWT_SECRET) {
  return jwt.sign({ ...tokenPayload(), ...overrides }, secret, {
    expiresIn: '1h',
  });
}

beforeEach(() => {
  isTokenBlacklisted.mockResolvedValue(false);
  findUnique.mockResolvedValue({ id: 'user-1', active: true });
});

describe('authenticateToken — cas nominal', () => {
  test('appelle next() et expose le payload et le token sur la requête', async () => {
    const token = signAccessToken();
    const req = bearer(token);
    const spy = createResponseSpy();
    const next = createNextSpy();

    await authenticateToken(req, spy.res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(spy.status).not.toHaveBeenCalled();
    expect(req.user).toMatchObject({ userId: 'user-1', profile: 'user' });
    expect(req.token).toBe(token);
  });

  test('ne charge que l’id et le statut actif de l’utilisateur', async () => {
    await authenticateToken(
      bearer(signAccessToken()),
      createResponseSpy().res,
      createNextSpy()
    );

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { id: true, active: true },
    });
  });
});

describe('authenticateToken — token manquant ou mal formé', () => {
  test.each([
    ['en-tête absent', undefined],
    ['schéma Basic', 'Basic dXNlcjpwYXNz'],
    ['token brut sans préfixe Bearer', 'abc.def.ghi'],
    ['préfixe en minuscules', 'bearer abc.def.ghi'],
  ])('renvoie 401 « Token manquant » (%s)', async (_label, authorization) => {
    const spy = createResponseSpy();
    const next = createNextSpy();

    await authenticateToken(
      createRequest({ headers: authorization ? { authorization } : {} }),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Token manquant' });
    expect(next).not.toHaveBeenCalled();
    expect(findUnique).not.toHaveBeenCalled();
  });

  test('renvoie 401 « Token manquant » pour un Bearer vide', async () => {
    const spy = createResponseSpy();

    await authenticateToken(
      createRequest({ headers: { authorization: 'Bearer ' } }),
      spy.res,
      createNextSpy()
    );

    expect(spy.status).toHaveBeenCalledWith(401);
  });
});

describe('authenticateToken — token invalide', () => {
  test('rejette une signature incorrecte', async () => {
    const spy = createResponseSpy();
    const next = createNextSpy();

    await authenticateToken(
      bearer(signAccessToken({}, OTHER_SECRET)),
      spy.res,
      next
    );

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Token invalide' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejette un token expiré', async () => {
    const expired = jwt.sign(tokenPayload(), JWT_SECRET, { expiresIn: '-1s' });
    const spy = createResponseSpy();

    await authenticateToken(bearer(expired), spy.res, createNextSpy());

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Token invalide' });
  });

  test('rejette un token qui n’est pas un JWT', async () => {
    const spy = createResponseSpy();

    await authenticateToken(bearer('n-importe-quoi'), spy.res, createNextSpy());

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Token invalide' });
  });

  test('rejette un token dont l’algorithme est « none »', async () => {
    const unsigned = jwt.sign(tokenPayload(), '', { algorithm: 'none' });
    const spy = createResponseSpy();

    await authenticateToken(bearer(unsigned), spy.res, createNextSpy());

    expect(spy.status).toHaveBeenCalledWith(401);
  });
});

describe('authenticateToken — révocation et état du compte', () => {
  test('rejette un token blacklisté avant de toucher à la base', async () => {
    isTokenBlacklisted.mockResolvedValue(true);
    const spy = createResponseSpy();
    const next = createNextSpy();

    await authenticateToken(bearer(signAccessToken()), spy.res, next);

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Token révoqué' });
    expect(findUnique).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test('rejette un utilisateur supprimé entre-temps', async () => {
    findUnique.mockResolvedValue(null);
    const spy = createResponseSpy();

    await authenticateToken(bearer(signAccessToken()), spy.res, createNextSpy());

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Utilisateur inactif' });
  });

  test('rejette un utilisateur désactivé', async () => {
    findUnique.mockResolvedValue({ id: 'user-1', active: false });
    const spy = createResponseSpy();

    await authenticateToken(bearer(signAccessToken()), spy.res, createNextSpy());

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Utilisateur inactif' });
  });

  test('renvoie 401 sans détail quand la base est indisponible', async () => {
    findUnique.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const spy = createResponseSpy();

    await authenticateToken(bearer(signAccessToken()), spy.res, createNextSpy());

    expect(spy.status).toHaveBeenCalledWith(401);
    expect(spy.json).toHaveBeenCalledWith({ error: 'Token invalide' });
  });
});
