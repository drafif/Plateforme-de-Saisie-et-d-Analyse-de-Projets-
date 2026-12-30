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
});
