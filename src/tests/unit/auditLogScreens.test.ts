import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import ProjectActivityLog from '../../components/ProjectActivityLog';
import SystemAuditLog from '../../components/SystemAuditLog';
import { apiClient } from '../../services/apiClient';

const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const page = (label: string, total: number) => ({
  data: [{
    id: label, timestamp: '2026-01-01T10:00:00.000Z', userId: 'u1', userDisplayName: 'Ali B',
    actionType: 'creation', projectId: PROJECT_ID, projectLabel: 'BIL', description: label,
  }],
  total,
});

let root: Root;
let container: HTMLElement;
let get: MockInstance<typeof apiClient.get>;
const params = (call = -1) =>
  Object.fromEntries(new URLSearchParams(String(get.mock.calls.at(call)?.[0]).split('?')[1]));
const render = (component: unknown, props: object = {}) =>
  act(async () => root.render(createElement(component as never, props)));
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const next = () =>
  act(async () => container.querySelector<HTMLButtonElement>('[title="Page suivante"]')!.click());
const change = (selector: string, value: string) =>
  act(async () => {
    const el = container.querySelector<HTMLInputElement>(selector)!;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  get = vi.spyOn(apiClient, 'get').mockResolvedValue(page('Entrée A', 60) as never);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('SystemAuditLog', () => {
  test('ne charge que la première page et affiche le total du serveur', async () => {
    await render(SystemAuditLog);
    expect(get).toHaveBeenCalledTimes(1);
    expect(params()).toEqual({ page: '1', pageSize: '25', sortBy: 'timestamp', sortOrder: 'desc' });
    expect(container.textContent).toContain('60 entrées');
    expect(container.textContent).toContain('Page 1 sur 3');
  });

  test('un filtre revient à la première page en un seul appel', async () => {
    await render(SystemAuditLog);
    await next();
    expect(params().page).toBe('2');
    get.mockClear();
    await change('select', 'suppression');
    expect(get).toHaveBeenCalledTimes(1);
    expect(params()).toMatchObject({ page: '1', actionType: 'suppression' });
  });

  test('la recherche attend la fin de la frappe', async () => {
    await render(SystemAuditLog);
    get.mockClear();
    await change('input[type="text"]', 'bud');
    await advance(100);
    await change('input[type="text"]', 'budget');
    await advance(299);
    expect(get).not.toHaveBeenCalled();
    await advance(1);
    expect(get).toHaveBeenCalledTimes(1);
    expect(params().search).toBe('budget');
  });

  test('la période couvre les journées entières, en heure locale', async () => {
    await render(SystemAuditLog);
    await change('[title="Date de début"]', '2026-01-05');
    await change('[title="Date de fin"]', '2026-01-06');
    expect(params()).toMatchObject({
      from: new Date(2026, 0, 5).toISOString(),
      to: new Date(2026, 0, 6, 23, 59, 59, 999).toISOString(),
    });
  });

  test('recharge la page affichée toutes les 60 s et au clic sur son onglet', async () => {
    await render(SystemAuditLog, { refreshKey: 1 });
    await next();
    get.mockClear();
    await advance(60_000);
    expect(get).toHaveBeenCalledTimes(1);
    expect(params().page).toBe('2');
    await render(SystemAuditLog, { refreshKey: 2 });
    expect(get).toHaveBeenCalledTimes(2);
  });

  test("signale un échec en gardant les données, puis l'efface au retour du serveur", async () => {
    await render(SystemAuditLog);
    get.mockRejectedValueOnce(new Error('Serveur indisponible'));
    await advance(60_000);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Serveur indisponible');
    expect(container.textContent).toContain('Entrée A');
    await advance(60_000);
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  test("ignore une réponse tardive d'un ancien filtre", async () => {
    await render(SystemAuditLog);
    let resolveSlow!: (value: unknown) => void;
    get.mockReturnValueOnce(new Promise((resolve) => { resolveSlow = resolve; }) as never);
    await change('select', 'suppression');
    get.mockResolvedValueOnce(page('Récente', 1) as never);
    await change('select', 'modification');
    await act(async () => resolveSlow(page('Périmée', 1)));
    expect(container.textContent).toContain('Récente');
    expect(container.textContent).not.toContain('Périmée');
  });
});

describe('ProjectActivityLog', () => {
  test("charge l'historique du seul projet, page par page", async () => {
    await render(ProjectActivityLog, { projectId: PROJECT_ID });
    expect(params()).toEqual({ page: '1', pageSize: '25', projectId: PROJECT_ID });
    await next();
    expect(params().page).toBe('2');
  });

  test('distingue historique vide et échec de chargement', async () => {
    get.mockResolvedValueOnce({ data: [], total: 0 } as never);
    await render(ProjectActivityLog, { projectId: PROJECT_ID });
    expect(container.textContent).toContain('Aucune action enregistrée');
    get.mockRejectedValueOnce(new Error('Panne'));
    await render(ProjectActivityLog, { projectId: PROJECT_ID, refreshKey: 1 });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Panne');
  });
});
