import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { ProjectBilateral } from '../../types';
import { apiClient } from '../../services/apiClient';
import { platformApi } from '../../services/platformApi';

const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const MATERIAL_ID = '22222222-2222-4222-8222-222222222222';

const serverMaterial = { id: MATERIAL_ID, reference: 'R1', label: 'PC', quantity: 1, price: 10, beneficiary: 'Autre' };

const project = {
  id: PROJECT_ID,
  type: 'bilateral',
  name: 'Projet',
  acronym: 'BIL',
  startDate: '2025-01-01',
  endDate: '2025-12-31',
  domains: ['Santé'],
  activities: [
    { id: 'act-b-saved-1', index: 1, label: 'Atelier', status: 'planifiée', beneficiaries: [], result: 'OK', startDate: '2025-02-01', endDate: '2025-03-01' },
  ],
  materials: [{ ...serverMaterial, quantity: 5 }],
} as unknown as ProjectBilateral;

describe('platformApi.saveProject', () => {
  beforeEach(() => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.endsWith('/materials')) return { data: [serverMaterial] } as never;
      if (url.endsWith('/activities')) return { data: [] } as never;
      return { ...project, activities: [], materials: [] } as never;
    });
    vi.spyOn(apiClient, 'put').mockResolvedValue({} as never);
    vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'a1' } as never);
  });

  test.each([
    [200, 'saved'],
    [202, 'pending'],
  ])('modification (%i) : enregistre activités et matériels', async (status, type) => {
    vi.spyOn(apiClient, 'putFull').mockResolvedValue({ status, data: { id: PROJECT_ID, message: 'ok' } } as never);

    const result = await platformApi.saveProject(project, true);

    expect(result.type).toBe(type);
    expect(result).toHaveProperty('project.id', PROJECT_ID);
    expect(apiClient.put).toHaveBeenCalledWith(
      `/projects/${PROJECT_ID}/materials/${MATERIAL_ID}`,
      expect.objectContaining({ quantity: 5 })
    );
    expect(apiClient.post).toHaveBeenCalledWith(
      `/projects/${PROJECT_ID}/activities`,
      expect.objectContaining({ label: 'Atelier' })
    );
  });

  test('création en attente : joint activités et matériels à la demande', async () => {
    const postFull = vi
      .spyOn(apiClient, 'postFull')
      .mockResolvedValue({ status: 202, data: { message: 'ok' } } as never);

    await platformApi.saveProject(project, false);

    expect(postFull).toHaveBeenCalledWith(
      '/projects',
      expect.objectContaining({
        activities: [expect.objectContaining({ label: 'Atelier', status: 'planifiee' })],
        materials: [expect.objectContaining({ reference: 'R1', quantity: 5 })],
      })
    );
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  test('modification : un champ facultatif vidé est envoyé à null', async () => {
    const putFull = vi
      .spyOn(apiClient, 'putFull')
      .mockResolvedValue({ status: 200, data: { id: PROJECT_ID } } as never);

    await platformApi.saveProject({ ...project, budgetTND: 5 }, true);

    expect(putFull.mock.calls[0][1]).toMatchObject({ budgetTND: 5, budgetDevise: null, description: null });
  });

  test('projet reporté : retire, rouvre ou décale les activités hors période', async () => {
    const id = (n: number) => `${n}3333333-3333-4333-8333-333333333333`;
    const server = (n: number, status: string) => ({
      id: id(n), projectId: PROJECT_ID, activityIndex: n, label: `A${n}`, status, result: 'OK',
      beneficiaries: [{ label: 'jeune', planned: 5, actual: status === 'realisee' ? 4 : null, count: 5 }],
      startDate: '2025-02-01T00:00:00.000Z', endDate: '2025-03-01T00:00:00.000Z',
    });
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.endsWith('/materials')) return { data: [] } as never;
      if (url.endsWith('/activities')) {
        return { data: [server(1, 'planifiee'), server(2, 'planifiee'), server(3, 'realisee')] } as never;
      }
      return { ...project, activities: [], materials: [] } as never;
    });
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue(undefined as never);
    const putFull = vi
      .spyOn(apiClient, 'putFull')
      .mockResolvedValue({ status: 200, data: { id: PROJECT_ID } } as never);
    const edited = (n: number, startDate: string, endDate: string) => ({
      id: id(n), index: n, label: `A${n}`, status: 'planifiée' as const, result: 'OK',
      beneficiaries: [{ label: 'jeune', planned: 5, actual: null }], startDate, endDate,
    });

    await platformApi.saveProject({
      ...project,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      activities: [edited(2, '2026-02-01', '2026-03-01'), edited(3, '', '')],
    }, true);

    expect(del.mock.calls[0][0]).toContain(id(1));
    expect(vi.mocked(apiClient.put).mock.calls[0]).toEqual([
      `/projects/${PROJECT_ID}/activities/${id(3)}`,
      { status: 'planifiee', beneficiaries: [{ label: 'jeune', planned: 5, actual: null }] },
    ]);
    expect(putFull.mock.calls[0][1]).toMatchObject({
      activityDates: [
        { id: id(2), startDate: '2026-02-01T12:00:00.000Z', endDate: '2026-03-01T12:00:00.000Z' },
        { id: id(3), startDate: null, endDate: null },
      ],
    });
  });

  test('modification : une activité inchangée n’est pas renvoyée', async () => {
    const activityId = '43333333-3333-4333-8333-333333333333';
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.endsWith('/materials')) return { data: [serverMaterial] } as never;
      if (url.endsWith('/activities')) {
        return { data: [{
          id: activityId, projectId: PROJECT_ID, activityIndex: 1, label: 'Atelier', status: 'planifiee',
          beneficiaries: [], result: null, startDate: null, endDate: null,
        }] } as never;
      }
      return { ...project, activities: [], materials: [] } as never;
    });
    const putFull = vi
      .spyOn(apiClient, 'putFull')
      .mockResolvedValue({ status: 200, data: { id: PROJECT_ID } } as never);
    vi.mocked(apiClient.put).mockClear();

    await platformApi.saveProject({
      ...project,
      materials: [serverMaterial],
      activities: [{ id: activityId, index: 1, label: 'Atelier', status: 'planifiée', beneficiaries: [], result: '', startDate: '', endDate: '' }],
    }, true);

    expect(apiClient.put).not.toHaveBeenCalled();
    expect(putFull.mock.calls[0][1]).not.toHaveProperty('activityDates');
  });
});
