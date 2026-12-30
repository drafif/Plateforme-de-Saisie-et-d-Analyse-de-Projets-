/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiClientError, apiClient } from '../../services/apiClient';
import { platformApi } from '../../services/platformApi';
import {
  diffApprovalValues,
  formatApprovalError,
  getChangedFields,
  getInitialRequestTab,
  getUnseenDecisions,
  parseEditedFields,
  parseEditedValue,
  toEditableValue,
} from '../../utils/approvalFields';
import type { ProjectApprovalRequest } from '../../types';

afterEach(() => vi.restoreAllMocks());

describe('approveApprovalRequest', () => {
  test('n’envoie jamais overrides à null', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue(undefined);
    await platformApi.approveApprovalRequest('r1');
    await platformApi.approveApprovalRequest('r1', { budgetTND: 5 });
    await platformApi.approveApprovalRequest('r1', undefined, 'Vu');
    expect(post.mock.calls.map((c) => c[1])).toEqual([{}, { overrides: { budgetTND: 5 } }, { note: 'Vu' }]);
  });
});

describe('parseEditedValue', () => {
  test.each([
    ['15000', 15000],
    ['15 000,50', 15000.5],
    ['15\u202f000', 15000],
  ])('convertit le budget %s', (text, expected) => {
    expect(parseEditedValue('budgetTND', text)).toBe(expected);
  });

  test.each(['', 'abc', '-5', '1.234,5'])('refuse le budget « %s »', (text) => {
    expect(() => parseEditedValue('budgetTND', text)).toThrow('montant invalide');
  });

  test('conserve les virgules dans les résultats', () => {
    const results = ['Un, deux', 'Trois'];
    expect(parseEditedValue('results', toEditableValue(results))).toEqual(results);
  });

  test('laisse le texte inchangé', () => {
    expect(parseEditedValue('name', 'Projet 1')).toBe('Projet 1');
  });
});

describe('formatApprovalError', () => {
  test('ajoute le détail par champ', () => {
    const error = new ApiClientError('Validation échouée', 400, {
      formErrors: [],
      fieldErrors: { summary: ['trop court'] },
    });
    expect(formatApprovalError(error, 'x')).toBe('Validation échouée — Résumé : trop court');
  });

  test('gère les erreurs sans détail', () => {
    expect(formatApprovalError(new Error('Réseau'), 'x')).toBe('Réseau');
    expect(formatApprovalError(null, 'défaut')).toBe('défaut');
  });
});

describe('getChangedFields', () => {
  test('ignore les champs inchangés et les valeurs vides équivalentes', () => {
    const payload = {
      previousValues: { name: 'A', acronym: 'X', description: null },
      proposedValues: { name: 'A', acronym: 'Y', description: '' },
    };
    expect(getChangedFields(payload)).toEqual([{ field: 'acronym', before: 'X', after: 'Y' }]);
  });
});

describe('diffApprovalValues', () => {
  test('ne marque que les mots modifiés', () => {
    expect(diffApprovalValues('un projet vert', 'un projet bleu')).toEqual([
      { type: 'same', text: 'un projet ' },
      { type: 'removed', text: 'vert' },
      { type: 'added', text: 'bleu' },
    ]);
  });

  test.each([
    [100, 250],
    [null, 'Texte'],
    ['Texte', ''],
  ])('remplace entièrement %s → %s', (before, after) => {
    expect(diffApprovalValues(before, after).map((p) => p.type)).toEqual(['removed', 'added']);
  });

  test('reconstitue les deux versions, retours à la ligne compris', () => {
    const [before, after] = ['a b\nc  d', 'a x\nc d e'];
    const parts = diffApprovalValues(before, after);
    const join = (skip: string) => parts.filter((p) => p.type !== skip).map((p) => p.text).join('');
    expect([join('added'), join('removed')]).toEqual([before, after]);
  });
});

describe('parseEditedFields', () => {
  test('ne convertit que les saisies modifiées (budget vide laissé tel quel)', () => {
    expect(
      parseEditedFields({ budgetDevise: '', name: 'B', budgetTND: '5' }, { budgetDevise: null, name: 'A', budgetTND: 5 })
    ).toEqual({ name: 'B' });
  });
});

describe('getUnseenDecisions', () => {
  test('exclut les demandes en attente et les décisions déjà vues', () => {
    const request = (id: string, status: string, requesterSeenAt: string | null) =>
      ({ id, status, requesterSeenAt }) as ProjectApprovalRequest;
    const requests = [
      request('1', 'PENDING', null),
      request('2', 'REJECTED', null),
      request('3', 'APPROVED', null),
      request('4', 'REJECTED', '2026-12-30T10:00:00.000Z'),
    ];
    expect(getUnseenDecisions(requests).map((r) => r.id)).toEqual(['2', '3']);
  });
});

describe('getInitialRequestTab', () => {
  const request = (status: string, reviewedAt: string | null, seen = false) =>
    ({ status, reviewedAt, updatedAt: '2026-01-01', requesterSeenAt: seen ? '2026-12-31' : null }) as ProjectApprovalRequest;

  test.each([
    ['aucune demande', [], 'PENDING'],
    ['décisions déjà vues', [request('APPROVED', '2026-12-30', true), request('PENDING', null)], 'PENDING'],
    ['approbation non vue', [request('REJECTED', '2026-12-30', true), request('APPROVED', '2026-12-29')], 'APPROVED'],
    ['rejet non vu', [request('REJECTED', '2026-12-29')], 'REJECTED'],
    ['les deux : la plus récente', [request('APPROVED', '2026-12-28'), request('REJECTED', '2026-12-29')], 'REJECTED'],
  ])('%s', (_label, requests, expected) => {
    expect(getInitialRequestTab(requests)).toBe(expected);
  });
});
