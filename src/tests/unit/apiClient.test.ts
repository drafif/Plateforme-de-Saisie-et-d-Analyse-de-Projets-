/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ApiClientError as ApiClientErrorType } from '../../services/apiClient';

const BASE_URL = 'http://api.test/api';

type FetchMock = ReturnType<typeof vi.fn>;

let fetchMock: FetchMock;

/**
 * apiClient est un singleton qui lit localStorage à la construction :
 * chaque test réimporte le module pour partir d'un état propre.
 */
async function loadApiClient() {
  vi.resetModules();
  return import('../../services/apiClient');
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function emptyResponse(status: number): Response {
  return new Response(null, { status });
}

function storeTokens(accessToken = 'access-1', refreshToken = 'refresh-1') {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

function lastRequest(call = 0) {
  const [url, init] = fetchMock.mock.calls[call] as [string, RequestInit];
  return { url, init, headers: new Headers(init.headers) };
}

beforeEach(() => {
  localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiClient — état de session', () => {
  test('n’est pas authentifié sans token stocké', async () => {
    const { apiClient } = await loadApiClient();

    expect(apiClient.isAuthenticated()).toBe(false);
  });

  test('est authentifié quand les deux tokens sont présents au chargement', async () => {
    storeTokens();
    const { apiClient } = await loadApiClient();

    expect(apiClient.isAuthenticated()).toBe(true);
  });

  test('n’est pas authentifié avec un seul des deux tokens', async () => {
    localStorage.setItem('accessToken', 'access-1');
    const { apiClient } = await loadApiClient();

    expect(apiClient.isAuthenticated()).toBe(false);
  });

  test('relit l’utilisateur stocké', async () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', email: 'a@b.tn', profile: 'admin' })
    );
    const { apiClient } = await loadApiClient();

    expect(apiClient.getStoredUser()).toMatchObject({ id: 'u1', profile: 'admin' });
  });

  test('retourne null si aucun utilisateur n’est stocké', async () => {
    const { apiClient } = await loadApiClient();

    expect(apiClient.getStoredUser()).toBeNull();
  });

  test('retourne null si l’utilisateur stocké est corrompu', async () => {
    localStorage.setItem('user', '{pas du json');
    const { apiClient } = await loadApiClient();

    expect(apiClient.getStoredUser()).toBeNull();
  });

  test('clearTokens purge les trois clés de stockage', async () => {
    storeTokens();
    localStorage.setItem('user', '{}');
    const { apiClient } = await loadApiClient();

    apiClient.clearTokens();

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(apiClient.isAuthenticated()).toBe(false);
  });
});

describe('apiClient — construction des requêtes', () => {
  test('préfixe l’endpoint par l’URL de base', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects');

    expect(lastRequest().url).toBe(`${BASE_URL}/projects`);
    expect(lastRequest().init.method).toBe('GET');
  });

  test('ajoute l’en-tête Authorization quand un access token est disponible', async () => {
    storeTokens('access-xyz');
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects');

    expect(lastRequest().headers.get('Authorization')).toBe('Bearer access-xyz');
  });

  test('n’ajoute pas d’en-tête Authorization sans token', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects');

    expect(lastRequest().headers.has('Authorization')).toBe(false);
  });

  test('sérialise le corps et pose le Content-Type sur un POST', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 'p1' }));
    const { apiClient } = await loadApiClient();

    await apiClient.post('/projects', { name: 'Projet' });

    const { init, headers } = lastRequest();
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"Projet"}');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  test('ne pose pas de Content-Type sur un POST sans corps', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    const { apiClient } = await loadApiClient();

    await apiClient.post('/auth/logout');

    expect(lastRequest().headers.has('Content-Type')).toBe(false);
  });

  test('utilise la méthode PUT et sérialise le corps', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    const { apiClient } = await loadApiClient();

    await apiClient.put('/projects/p1', { name: 'Modifié' });

    expect(lastRequest().init.method).toBe('PUT');
    expect(lastRequest().init.body).toBe('{"name":"Modifié"}');
  });

  test('utilise la méthode DELETE', async () => {
    fetchMock.mockResolvedValue(emptyResponse(204));
    const { apiClient } = await loadApiClient();

    await apiClient.delete('/projects/p1');

    expect(lastRequest().init.method).toBe('DELETE');
  });

  test('transmet les cookies de session', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects');

    expect(lastRequest().init.credentials).toBe('include');
  });
});

describe('apiClient — lecture des réponses', () => {
  test('désérialise une réponse JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [1, 2], total: 2 }));
    const { apiClient } = await loadApiClient();

    await expect(apiClient.get('/projects')).resolves.toEqual({
      data: [1, 2],
      total: 2,
    });
  });

  test('retourne undefined sur un 204 No Content', async () => {
    fetchMock.mockResolvedValue(emptyResponse(204));
    const { apiClient } = await loadApiClient();

    await expect(apiClient.delete('/projects/p1')).resolves.toBeUndefined();
  });

  test('retourne undefined sur un corps vide', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 200 }));
    const { apiClient } = await loadApiClient();

    await expect(apiClient.get('/projects')).resolves.toBeUndefined();
  });
});

describe('apiClient — erreurs serveur', () => {
  test('remonte le message d’erreur et le statut de l’API', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'Validation échouée', details: { x: 1 } }, 400)
    );
    const { apiClient, ApiClientError } = await loadApiClient();

    const error = (await apiClient
      .get('/projects')
      .catch((err: unknown) => err)) as ApiClientErrorType;

    expect(error).toBeInstanceOf(ApiClientError);
    expect(error.message).toBe('Validation échouée');
    expect(error.status).toBe(400);
    expect(error.details).toEqual({ x: 1 });
  });

  test('retombe sur un message générique si le corps n’est pas du JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>500</html>', { status: 500 }));
    const { apiClient } = await loadApiClient();

    const error = (await apiClient
      .get('/projects')
      .catch((err: unknown) => err)) as ApiClientErrorType;

    expect(error.message).toBe('Erreur HTTP 500');
    expect(error.status).toBe(500);
  });

  test('propage une panne réseau', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const { apiClient } = await loadApiClient();

    await expect(apiClient.get('/projects')).rejects.toThrow('Failed to fetch');
  });

  test('ne tente pas de rafraîchir sur un 403', async () => {
    storeTokens();
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Accès refusé' }, 403));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects').catch(() => undefined);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('apiClient — rafraîchissement automatique sur 401', () => {
  test('rejoue la requête avec le nouveau token après un refresh réussi', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ error: 'Token invalide' }, 401))
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: 'access-new', refreshToken: 'refresh-new' })
      )
      .mockResolvedValueOnce(jsonResponse({ data: [] }));
    const { apiClient } = await loadApiClient();

    await expect(apiClient.get('/projects')).resolves.toEqual({ data: [] });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(lastRequest(1).url).toBe(`${BASE_URL}/auth/refresh`);
    expect(lastRequest(2).headers.get('Authorization')).toBe('Bearer access-new');
  });

  test('persiste la nouvelle paire de tokens', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: 'access-new', refreshToken: 'refresh-new' })
      )
      .mockResolvedValueOnce(jsonResponse({ data: [] }));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects');

    expect(localStorage.getItem('accessToken')).toBe('access-new');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-new');
  });

  test('envoie le refresh token courant au endpoint de rafraîchissement', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: 'a', refreshToken: 'r' })
      )
      .mockResolvedValueOnce(jsonResponse({}));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects');

    expect(lastRequest(1).init.body).toBe('{"refreshToken":"refresh-old"}');
  });

  test('ne tente pas de rafraîchir sans refresh token', async () => {
    localStorage.setItem('accessToken', 'access-old');
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Token invalide' }, 401));
    const { apiClient } = await loadApiClient();

    await apiClient.get('/projects').catch(() => undefined);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('ne rejoue pas le endpoint de rafraîchissement lui-même', async () => {
    storeTokens();
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Token révoqué' }, 401));
    const { apiClient } = await loadApiClient();

    await apiClient
      .post('/auth/refresh', { refreshToken: 'refresh-1' })
      .catch(() => undefined);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('ne déclenche qu’un seul rafraîchissement pour des requêtes concurrentes', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/auth/refresh')) {
        return Promise.resolve(
          jsonResponse({ accessToken: 'access-new', refreshToken: 'refresh-new' })
        );
      }
      const header = fetchMock.mock.calls.filter((call) =>
        String(call[0]).endsWith('/auth/refresh')
      ).length;
      return Promise.resolve(
        header === 0 ? emptyResponse(401) : jsonResponse({ ok: true })
      );
    });
    const { apiClient } = await loadApiClient();

    await Promise.all([
      apiClient.get('/projects'),
      apiClient.get('/admin/users'),
      apiClient.get('/audit-logs'),
    ]);

    const refreshCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).endsWith('/auth/refresh')
    );
    expect(refreshCalls).toHaveLength(1);
  });
});

describe('apiClient — expiration de session', () => {
  test('purge les tokens et notifie quand le refresh échoue', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(jsonResponse({ error: 'Token révoqué' }, 401));
    const { apiClient } = await loadApiClient();
    const onExpired = vi.fn();
    apiClient.setSessionExpiredHandler(onExpired);

    const error = (await apiClient
      .get('/projects')
      .catch((err: unknown) => err)) as ApiClientErrorType;

    expect(error.message).toBe('Session expirée');
    expect(error.status).toBe(401);
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });

  test('traite une réponse de refresh incomplète comme un échec', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(jsonResponse({ accessToken: 'access-new' }));
    const { apiClient } = await loadApiClient();
    const onExpired = vi.fn();
    apiClient.setSessionExpiredHandler(onExpired);

    await expect(apiClient.get('/projects')).rejects.toThrow('Session expirée');
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  test('traite une panne réseau pendant le refresh comme un échec', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const { apiClient } = await loadApiClient();
    const onExpired = vi.fn();
    apiClient.setSessionExpiredHandler(onExpired);

    await expect(apiClient.get('/projects')).rejects.toThrow('Session expirée');
  });

  test('un handler retiré n’est plus appelé', async () => {
    storeTokens('access-old', 'refresh-old');
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(emptyResponse(401));
    const { apiClient } = await loadApiClient();
    const onExpired = vi.fn();
    apiClient.setSessionExpiredHandler(onExpired);
    apiClient.setSessionExpiredHandler(null);

    await apiClient.get('/projects').catch(() => undefined);

    expect(onExpired).not.toHaveBeenCalled();
  });
});

describe('apiClient — login / logout', () => {
  test('login enregistre les tokens et l’utilisateur', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
        user: { id: 'u1', email: 'a@b.tn', profile: 'admin' },
      })
    );
    const { apiClient } = await loadApiClient();

    const tokens = await apiClient.login('a@b.tn', 'secret');

    expect(tokens.accessToken).toBe('access-1');
    expect(localStorage.getItem('accessToken')).toBe('access-1');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-1');
    expect(JSON.parse(localStorage.getItem('user') ?? '{}')).toMatchObject({
      id: 'u1',
    });
    expect(apiClient.isAuthenticated()).toBe(true);
  });

  test('login transmet les identifiants au bon endpoint', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ accessToken: 'a', refreshToken: 'r', user: {} })
    );
    const { apiClient } = await loadApiClient();

    await apiClient.login('a@b.tn', 'secret');

    expect(lastRequest().url).toBe(`${BASE_URL}/auth/login`);
    expect(lastRequest().init.body).toBe(
      '{"email":"a@b.tn","password":"secret"}'
    );
  });

  test('login en échec ne stocke aucun token', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'Identifiants invalides' }, 401)
    );
    const { apiClient } = await loadApiClient();

    await expect(apiClient.login('a@b.tn', 'faux')).rejects.toThrow(
      'Identifiants invalides'
    );
    expect(localStorage.getItem('accessToken')).toBeNull();
  });

  test('logout révoque le refresh token côté serveur puis purge le stockage', async () => {
    storeTokens();
    fetchMock.mockResolvedValue(jsonResponse({ success: true }));
    const { apiClient } = await loadApiClient();
    const onExpired = vi.fn();
    apiClient.setSessionExpiredHandler(onExpired);

    await apiClient.logout();

    expect(lastRequest().url).toBe(`${BASE_URL}/auth/logout`);
    expect(lastRequest().init.body).toBe('{"refreshToken":"refresh-1"}');
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  test('logout purge le stockage même si l’appel serveur échoue', async () => {
    storeTokens();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const { apiClient } = await loadApiClient();
    apiClient.setSessionExpiredHandler(vi.fn());

    await apiClient.logout().catch(() => undefined);

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });

  test('logout sans session n’appelle pas le serveur', async () => {
    const { apiClient } = await loadApiClient();
    apiClient.setSessionExpiredHandler(vi.fn());

    await apiClient.logout();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
