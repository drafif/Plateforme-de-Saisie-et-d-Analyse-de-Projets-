import { corsConfig } from '../../config/cors';

jest.mock('../../config/env', () => ({
  env: {
    FRONTEND_URLS: ['http://localhost:3000', 'https://app.example.tn'],
  },
}));

interface OriginDecision {
  error: Error | null;
  allowed: unknown;
}

/** Exécute la fonction `origin` de CORS et renvoie le résultat du callback. */
function checkOrigin(origin: string | undefined): OriginDecision {
  const originFn = corsConfig.origin;
  if (typeof originFn !== 'function') {
    throw new Error('corsConfig.origin doit être une fonction');
  }

  const decision: OriginDecision = { error: null, allowed: undefined };
  originFn(origin, (err, allow) => {
    decision.error = err;
    decision.allowed = allow;
  });

  return decision;
}

describe('corsConfig.origin', () => {
  test('autorise une requête sans Origin (outils serveur à serveur)', () => {
    const { error, allowed } = checkOrigin(undefined);

    expect(error).toBeNull();
    expect(allowed).toBe(true);
  });

  test.each(['http://localhost:3000', 'https://app.example.tn'])(
    'autorise l’origine déclarée %s',
    (origin) => {
      const { error, allowed } = checkOrigin(origin);

      expect(error).toBeNull();
      expect(allowed).toBe(true);
    }
  );

  test('refuse une origine inconnue', () => {
    const { error, allowed } = checkOrigin('https://malicious-site.com');

    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toContain('CORS policy');
    expect(allowed).toBeUndefined();
  });

  test.each([
    'http://localhost:3000/',
    'http://localhost:3001',
    'https://localhost:3000',
    'http://evil.localhost:3000',
    'HTTP://LOCALHOST:3000',
  ])('refuse la variante non exactement déclarée %s', (origin) => {
    const { error } = checkOrigin(origin);

    expect(error).toBeInstanceOf(Error);
  });

  test('refuse une origine préfixée par une origine autorisée', () => {
    const { error } = checkOrigin('https://app.example.tn.evil.com');

    expect(error).toBeInstanceOf(Error);
  });

  test('mentionne l’origine rejetée dans le message d’erreur', () => {
    const { error } = checkOrigin('https://evil.test');

    expect(error?.message).toBe(
      'CORS policy: Origin https://evil.test non autorisée'
    );
  });
});

describe('corsConfig — en-têtes', () => {
  test('active les credentials', () => {
    expect(corsConfig.credentials).toBe(true);
  });

  test('n’autorise pas les méthodes non utilisées par l’API', () => {
    expect(corsConfig.methods).toEqual(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']);
    expect(corsConfig.methods).not.toContain('TRACE');
  });

  test('limite les en-têtes de requête acceptés', () => {
    expect(corsConfig.allowedHeaders).toEqual(['Content-Type', 'Authorization']);
  });

  test('expose X-Total-Count au navigateur', () => {
    expect(corsConfig.exposedHeaders).toEqual(['X-Total-Count']);
  });

  test('met en cache le préflight 24 h', () => {
    expect(corsConfig.maxAge).toBe(86400);
  });
});
