import jwt from 'jsonwebtoken';
import { JwtBlacklistService, hashToken } from '../../services/jwtBlacklistService';

const findFirst = jest.fn();
const upsert = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    jwtBlacklist: {
      findFirst: (...args: unknown[]) => findFirst(...args),
      upsert: (...args: unknown[]) => upsert(...args),
    },
  },
}));

const SECRET = 'unit_test_secret_0123456789abcdef0123456789';

/** exp est exprimé en secondes depuis l'epoch dans un JWT. */
const EXP_SECONDS = Math.floor(Date.UTC(2030, 0, 1) / 1000);

function signToken(claims: Record<string, unknown>) {
  return jwt.sign(claims, SECRET);
}

describe('hashToken', () => {
  test('produit le SHA-256 hexadécimal attendu', () => {
    expect(hashToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });

  test('est déterministe', () => {
    expect(hashToken('un.jwt.quelconque')).toBe(hashToken('un.jwt.quelconque'));
  });

  test('produit 64 caractères hexadécimaux', () => {
    expect(hashToken('token')).toMatch(/^[0-9a-f]{64}$/);
  });

  test('distingue deux tokens différents', () => {
    expect(hashToken('token-a')).not.toBe(hashToken('token-b'));
  });

  test('gère la chaîne vide', () => {
    expect(hashToken('')).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('JwtBlacklistService.isTokenBlacklisted', () => {
  const service = new JwtBlacklistService();

  test('retourne true quand une entrée non expirée existe', async () => {
    findFirst.mockResolvedValue({ id: 'bl-1' });

    await expect(service.isTokenBlacklisted('token')).resolves.toBe(true);
  });

  test('retourne false quand aucune entrée ne correspond', async () => {
    findFirst.mockResolvedValue(null);

    await expect(service.isTokenBlacklisted('token')).resolves.toBe(false);
  });

  test('recherche par hash et filtre les entrées expirées', async () => {
    findFirst.mockResolvedValue(null);

    await service.isTokenBlacklisted('token');

    const where = findFirst.mock.calls[0][0].where;
    expect(where.tokenHash).toBe(hashToken('token'));
    expect(where.expiresAt.gt).toBeInstanceOf(Date);
  });

  test('ne transmet jamais le token en clair à la base', async () => {
    findFirst.mockResolvedValue(null);

    await service.isTokenBlacklisted('token-secret');

    expect(JSON.stringify(findFirst.mock.calls[0][0])).not.toContain(
      'token-secret'
    );
  });
});

describe('JwtBlacklistService.blacklistToken', () => {
  const service = new JwtBlacklistService();

  test('enregistre le hash, l’utilisateur et l’expiration du token', async () => {
    const token = signToken({ jti: 'jti-1', exp: EXP_SECONDS });

    await service.blacklistToken(token, 'user-1');

    expect(upsert).toHaveBeenCalledWith({
      where: { tokenId: 'jti-1' },
      create: {
        tokenId: 'jti-1',
        userId: 'user-1',
        tokenHash: hashToken(token),
        expiresAt: new Date(EXP_SECONDS * 1000),
      },
      update: {
        tokenHash: hashToken(token),
        expiresAt: new Date(EXP_SECONDS * 1000),
      },
    });
  });

  test('refuse un token sans jti', async () => {
    const token = signToken({ exp: EXP_SECONDS });

    await expect(service.blacklistToken(token, 'user-1')).rejects.toThrow(
      'Token invalide pour blacklist'
    );
    expect(upsert).not.toHaveBeenCalled();
  });

  test('refuse un token sans exp', async () => {
    const token = jwt.sign({ jti: 'jti-1' }, SECRET, { noTimestamp: true });

    await expect(service.blacklistToken(token, 'user-1')).rejects.toThrow(
      'Token invalide pour blacklist'
    );
  });

  test('refuse une chaîne qui n’est pas un JWT', async () => {
    await expect(service.blacklistToken('pas-un-jwt', 'user-1')).rejects.toThrow(
      'Token invalide pour blacklist'
    );
  });

  test('refuse une chaîne vide', async () => {
    await expect(service.blacklistToken('', 'user-1')).rejects.toThrow(
      'Token invalide pour blacklist'
    );
  });

  test('utilise un upsert pour supporter une double révocation du même jti', async () => {
    const token = signToken({ jti: 'jti-2', exp: EXP_SECONDS });

    await service.blacklistToken(token, 'user-1');
    await service.blacklistToken(token, 'user-1');

    expect(upsert).toHaveBeenCalledTimes(2);
  });
});
