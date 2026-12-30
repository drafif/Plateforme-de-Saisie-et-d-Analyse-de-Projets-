/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiClientError, apiClient } from '../../services/apiClient';
import { platformApi } from '../../services/platformApi';
import { formatApprovalError, parseEditedValue, toEditableValue } from '../../utils/approvalFields';

afterEach(() => vi.restoreAllMocks());

describe('approveApprovalRequest', () => {
  test('n’envoie jamais overrides à null', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue(undefined);
    await platformApi.approveApprovalRequest('r1');
    await platformApi.approveApprovalRequest('r1', { budgetTND: 5 });
    expect(post.mock.calls.map((c) => c[1])).toEqual([{}, { overrides: { budgetTND: 5 } }]);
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
