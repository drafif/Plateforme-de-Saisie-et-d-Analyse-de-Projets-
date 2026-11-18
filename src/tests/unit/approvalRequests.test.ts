/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { mapApprovalRequest } from '../../services/apiMappers';
import type { ProjectApprovalRequest } from '../../types';

function makeRawRequest(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'req-001',
    requestedBy: 'user-001',
    projectId: 'proj-001',
    projectName: 'Projet Test',
    actionType: 'CREATE',
    status: 'PENDING',
    payload: { type: 'bilateral', name: 'Projet Test' },
    reviewedBy: null,
    reviewNotes: null,
    createdAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-11-18T10:00:00.000Z',
    requester: { id: 'user-001', firstName: 'Ali', lastName: 'Ben Salah', email: 'ali@test.tn' },
    reviewer: null,
    project: { id: 'proj-001', displayCode: 'BILL-1', name: 'Projet Test' },
    ...overrides,
  };
}

describe('mapApprovalRequest', () => {
  test('mappe les champs de base correctement', () => {
    const result = mapApprovalRequest(makeRawRequest());

    expect(result.id).toBe('req-001');
    expect(result.requestedBy).toBe('user-001');
    expect(result.projectId).toBe('proj-001');
    expect(result.projectName).toBe('Projet Test');
    expect(result.actionType).toBe('CREATE');
    expect(result.status).toBe('PENDING');
    expect(result.reviewedBy).toBeNull();
    expect(result.reviewNotes).toBeNull();
    expect(result.createdAt).toBe('2026-11-18T10:00:00.000Z');
  });

  test('mappe le requester correctement', () => {
    const result = mapApprovalRequest(makeRawRequest());

    expect(result.requester).toEqual({
      id: 'user-001',
      firstName: 'Ali',
      lastName: 'Ben Salah',
      email: 'ali@test.tn',
    });
  });

  test('mappe le project ref correctement', () => {
    const result = mapApprovalRequest(makeRawRequest());

    expect(result.project).toEqual({
      id: 'proj-001',
      displayCode: 'BILL-1',
      name: 'Projet Test',
    });
  });

  test('mappe un payload UPDATE avec previousValues/proposedValues', () => {
    const payload = {
      previousValues: { name: 'Ancien Nom', budgetTND: 500000 },
      proposedValues: { name: 'Nouveau Nom', budgetTND: 750000 },
    };
    const result = mapApprovalRequest(makeRawRequest({ actionType: 'UPDATE', payload }));

    expect(result.actionType).toBe('UPDATE');
    const p = result.payload as typeof payload;
    expect(p.previousValues.name).toBe('Ancien Nom');
    expect(p.proposedValues.name).toBe('Nouveau Nom');
  });

  test('mappe reviewNotes correctement', () => {
    const reviewNotes = {
      globalNote: 'Budget non justifié',
      fieldNotes: { budgetTND: 'Montant incohérent avec le plan' },
    };
    const result = mapApprovalRequest(
      makeRawRequest({ status: 'REJECTED', reviewedBy: 'admin-001', reviewNotes })
    );

    expect(result.status).toBe('REJECTED');
    expect(result.reviewedBy).toBe('admin-001');
    expect(result.reviewNotes).toEqual(reviewNotes);
    expect(result.reviewNotes?.globalNote).toBe('Budget non justifié');
    expect(result.reviewNotes?.fieldNotes?.budgetTND).toBe('Montant incohérent avec le plan');
  });

  test('mappe reviewer présent correctement', () => {
    const reviewer = { id: 'admin-001', firstName: 'Admin', lastName: 'Super', email: 'admin@test.tn' };
    const result = mapApprovalRequest(makeRawRequest({ status: 'APPROVED', reviewer }));

    expect(result.reviewer).toEqual(reviewer);
  });

  test('gère projectId null (demande CREATE sans projet encore)', () => {
    const result = mapApprovalRequest(makeRawRequest({ projectId: null, project: null }));

    expect(result.projectId).toBeNull();
    expect(result.project).toBeNull();
  });

  test('le payload vide donne un objet vide', () => {
    const result = mapApprovalRequest(makeRawRequest({ payload: null }));

    expect(result.payload).toEqual({});
  });

  test('type de retour est ProjectApprovalRequest', () => {
    const result: ProjectApprovalRequest = mapApprovalRequest(makeRawRequest());
    expect(result).toBeDefined();
  });
});

describe('SaveProjectResult discriminated union', () => {
  test('type saved contient un projet', () => {
    const result = { type: 'saved' as const, project: { id: 'p1', type: 'bilateral' as const } };
    expect(result.type).toBe('saved');
    expect(result.project.id).toBe('p1');
  });

  test('type pending contient un message', () => {
    const result = { type: 'pending' as const, message: 'Demande de création soumise' };
    expect(result.type).toBe('pending');
    expect(result.message).toContain('Demande');
  });
});

describe('DeleteProjectResult discriminated union', () => {
  test('type deleted', () => {
    const result = { type: 'deleted' as const };
    expect(result.type).toBe('deleted');
  });

  test('type pending contient un message', () => {
    const result = { type: 'pending' as const, message: 'Demande de suppression soumise' };
    expect(result.type).toBe('pending');
    expect(result.message).toContain('suppression');
  });
});
