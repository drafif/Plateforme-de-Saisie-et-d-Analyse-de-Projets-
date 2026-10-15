import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthService, type TokenPayload } from '../../services/authService';

const ACCESS_SECRET = 'unit_test_access_secret_0123456789abcdef0123';
const REFRESH_SECRET = 'unit_test_refresh_secret_0123456789abcdef012';
const PASSWORD = 'MotDePasse!42';

const findUnique = jest.fn();
const isTokenBlacklisted = jest.fn();
const blacklistToken = jest.fn();

jest.mock('../../config/env', () => ({
  env: {
    JWT_SECRET: 'unit_test_access_secret_0123456789abcdef0123',
    JWT_REFRESH_SECRET: 'unit_test_refresh_secret_0123456789abcdef012',
    JWT_EXPIRY: '15m',
    JWT_REFRESH_EXPIRY: '7d',
  },
}));

jest.mock('../../config/database', () => ({
  prisma: { user: { findUnique: (...args: unknown[]) => findUnique(...args) } },
}));

jest.mock('../../services/jwtBlacklistService', () => ({
  JwtBlacklistService: jest.fn().mockImplementation(() => ({
    isTokenBlacklisted: (token: string) => isTokenBlacklisted(token),
    blacklistToken: (token: string, userId: string) =>
      blacklistToken(token, userId),
  })),
}));

let passwordHash: string;

function dbUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    email: 'user@example.tn',
    firstName: 'Ahmed',
    lastName: 'Ben Ali',
    profile: 'user',
    active: true,
    passwordHash,
    ...overrides,
  };
}

beforeAll(async () => {
  passwordHash = await bcrypt.hash(PASSWORD, 4);
});

beforeEach(() => {
  isTokenBlacklisted.mockResolvedValue(false);
  blacklistToken.mockResolvedValue(undefined);
});

describe('AuthService.login — cas nominal', () => {
  test('retourne un access token, un refresh token et le résumé utilisateur', async () => {
    findUnique.mockResolvedValue(dbUser());

    const result = await new AuthService().login('user@example.tn', PASSWORD);

    expect(result.user).toEqual({
      id: 'user-1',
      email: 'user@example.tn',
      firstName: 'Ahmed',
      lastName: 'Ben Ali',
      profile: 'user',
    });
    expect(typeof result.accessToken).toBe('string');
    expect(typeof result.refreshToken).toBe('string');
  });

  test('n’expose jamais le hash du mot de passe', async () => {
    findUnique.mockResolvedValue(dbUser());

    const result = await new AuthService().login('user@example.tn', PASSWORD);

    expect(JSON.stringify(result.user)).not.toContain(passwordHash);
    expect('passwordHash' in result.user).toBe(false);
  });

  test('signe un access token vérifiable contenant les claims attendus', async () => {
    findUnique.mockResolvedValue(dbUser({ profile: 'admin' }));

    const { accessToken } = await new AuthService().login(
      'user@example.tn',
      PASSWORD
    );
    const decoded = jwt.verify(accessToken, ACCESS_SECRET) as TokenPayload;

    expect(decoded).toMatchObject({
      userId: 'user-1',
      email: 'user@example.tn',
      profile: 'admin',
    });
    expect(decoded.jti).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('signe le refresh token avec un secret distinct de l’access token', async () => {
    findUnique.mockResolvedValue(dbUser());

    const { accessToken, refreshToken } = await new AuthService().login(
      'user@example.tn',
      PASSWORD
    );

    expect(() => jwt.verify(refreshToken, ACCESS_SECRET)).toThrow();
    expect(() => jwt.verify(accessToken, REFRESH_SECRET)).toThrow();
    expect(() => jwt.verify(refreshToken, REFRESH_SECRET)).not.toThrow();
  });

  test('attribue un jti différent à l’access et au refresh token', async () => {
    findUnique.mockResolvedValue(dbUser());

    const { accessToken, refreshToken } = await new AuthService().login(
      'user@example.tn',
      PASSWORD
    );
    const access = jwt.verify(accessToken, ACCESS_SECRET) as TokenPayload;
    const refresh = jwt.verify(refreshToken, REFRESH_SECRET) as TokenPayload;

    expect(access.jti).not.toBe(refresh.jti);
  });

  test('recherche l’utilisateur par son email', async () => {
    findUnique.mockResolvedValue(dbUser());

    await new AuthService().login('user@example.tn', PASSWORD);

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'user@example.tn' },
    });
  });
});

describe('AuthService.login — échecs', () => {
  test('renvoie un message générique quand l’utilisateur est inconnu', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      new AuthService().login('inconnu@example.tn', PASSWORD)
    ).rejects.toThrow('Identifiants invalides');
  });

  test('renvoie un message générique quand le compte est désactivé', async () => {
    findUnique.mockResolvedValue(dbUser({ active: false }));

    await expect(
      new AuthService().login('user@example.tn', PASSWORD)
    ).rejects.toThrow('Identifiants invalides');
  });

  test('renvoie un message générique quand le mot de passe est faux', async () => {
    findUnique.mockResolvedValue(dbUser());

    await expect(
      new AuthService().login('user@example.tn', 'MauvaisMotDePasse')
    ).rejects.toThrow('Identifiants invalides');
  });

  test('rejette un mot de passe vide', async () => {
    findUnique.mockResolvedValue(dbUser());

    await expect(new AuthService().login('user@example.tn', '')).rejects.toThrow(
      'Identifiants invalides'
    );
  });

  test('ne distingue pas compte inexistant et mot de passe erroné', async () => {
    findUnique.mockResolvedValue(null);
    const unknownUser = await new AuthService()
      .login('inconnu@example.tn', PASSWORD)
      .catch((error: Error) => error.message);

    findUnique.mockResolvedValue(dbUser());
    const wrongPassword = await new AuthService()
      .login('user@example.tn', 'faux')
      .catch((error: Error) => error.message);

    expect(unknownUser).toBe(wrongPassword);
  });
});

describe('AuthService.refreshAccessToken', () => {
  function signRefresh(payload: Partial<TokenPayload> = {}) {
    return jwt.sign(
      {
        userId: 'user-1',
        email: 'user@example.tn',
        profile: 'user',
        jti: 'refresh-jti',
        ...payload,
      },
      REFRESH_SECRET,
      { expiresIn: '7d' }
    );
  }

  test('émet une nouvelle paire de tokens', async () => {
    findUnique.mockResolvedValue(dbUser());
    const oldRefresh = signRefresh();

    const result = await new AuthService().refreshAccessToken(oldRefresh);

    expect(jwt.verify(result.accessToken, ACCESS_SECRET)).toMatchObject({
      userId: 'user-1',
    });
    expect(result.refreshToken).not.toBe(oldRefresh);
  });

  test('révoque l’ancien refresh token (rotation)', async () => {
    findUnique.mockResolvedValue(dbUser());
    const oldRefresh = signRefresh();

    await new AuthService().refreshAccessToken(oldRefresh);

    expect(blacklistToken).toHaveBeenCalledWith(oldRefresh, 'user-1');
  });

  test('rejette un refresh token signé avec le secret d’access', async () => {
    const forged = jwt.sign({ userId: 'user-1', jti: 'x' }, ACCESS_SECRET);

    await expect(new AuthService().refreshAccessToken(forged)).rejects.toThrow(
      'Refresh token invalide'
    );
  });

  test('rejette un refresh token expiré', async () => {
    const expired = jwt.sign({ userId: 'user-1', jti: 'x' }, REFRESH_SECRET, {
      expiresIn: '-1s',
    });

    await expect(new AuthService().refreshAccessToken(expired)).rejects.toThrow(
      'Refresh token invalide'
    );
  });

  test('rejette une chaîne qui n’est pas un JWT', async () => {
    await expect(
      new AuthService().refreshAccessToken('pas-un-jwt')
    ).rejects.toThrow('Refresh token invalide');
  });

  test('rejette un refresh token déjà révoqué', async () => {
    isTokenBlacklisted.mockResolvedValue(true);

    await expect(
      new AuthService().refreshAccessToken(signRefresh())
    ).rejects.toThrow('Token révoqué');
    expect(findUnique).not.toHaveBeenCalled();
  });

  test('rejette un refresh token dont l’utilisateur a été supprimé', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      new AuthService().refreshAccessToken(signRefresh())
    ).rejects.toThrow('Utilisateur invalide');
  });

  test('rejette un refresh token dont le compte a été désactivé', async () => {
    findUnique.mockResolvedValue(dbUser({ active: false }));

    await expect(
      new AuthService().refreshAccessToken(signRefresh())
    ).rejects.toThrow('Utilisateur invalide');
  });

  test('ne révoque pas l’ancien token quand le compte est invalide', async () => {
    findUnique.mockResolvedValue(null);

    await new AuthService().refreshAccessToken(signRefresh()).catch(() => undefined);

    expect(blacklistToken).not.toHaveBeenCalled();
  });

  test('recharge l’utilisateur depuis l’id du token et non depuis ses claims', async () => {
    findUnique.mockResolvedValue(dbUser({ profile: 'user' }));

    const result = await new AuthService().refreshAccessToken(
      signRefresh({ profile: 'admin' })
    );
    const decoded = jwt.verify(result.accessToken, ACCESS_SECRET) as TokenPayload;

    expect(findUnique).toHaveBeenCalledWith({ where: { id: 'user-1' } });
    expect(decoded.profile).toBe('user');
  });
});

describe('AuthService.logout', () => {
  test('révoque l’access token et le refresh token', async () => {
    await new AuthService().logout('access-token', 'refresh-token', 'user-1');

    expect(blacklistToken).toHaveBeenCalledWith('access-token', 'user-1');
    expect(blacklistToken).toHaveBeenCalledWith('refresh-token', 'user-1');
    expect(blacklistToken).toHaveBeenCalledTimes(2);
  });

  test('propage l’erreur si la révocation échoue', async () => {
    blacklistToken.mockRejectedValue(new Error('Token invalide pour blacklist'));

    await expect(
      new AuthService().logout('bad', 'bad', 'user-1')
    ).rejects.toThrow('Token invalide pour blacklist');
  });
});

describe('AuthService.isTokenBlacklisted', () => {
  test('délègue au service de blacklist', async () => {
    isTokenBlacklisted.mockResolvedValue(true);

    await expect(new AuthService().isTokenBlacklisted('t')).resolves.toBe(true);
    expect(isTokenBlacklisted).toHaveBeenCalledWith('t');
  });
});
