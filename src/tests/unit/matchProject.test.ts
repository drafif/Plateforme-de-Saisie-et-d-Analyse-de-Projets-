/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { matchProject, DEFAULT_SEARCH_PARAMS } from '../../components/AdvancedSearch';
import { makeBilateralProject } from './fixtures/projects';

describe('matchProject', () => {
  test('filtre budget minimum', () => {
    const p = makeBilateralProject({ budgetTND: 500_000 });
    expect(matchProject(p, { ...DEFAULT_SEARCH_PARAMS, minBudget: '600000' })).toBeNull();
    expect(matchProject(p, { ...DEFAULT_SEARCH_PARAMS, minBudget: '400000' })?.project.id).toBe(p.id);
  });

  test('filtre taux de réalisation minimum', () => {
    const p = makeBilateralProject({
      activities: [
        {
          id: 'a1',
          index: 1,
          label: 'Act',
          status: 'planifiée',
          beneficiaries: [],
          result: '',
          startDate: '2025-01-01',
          endDate: '2025-12-31',
        },
      ],
    });
    expect(matchProject(p, { ...DEFAULT_SEARCH_PARAMS, minCompletion: '50' })).toBeNull();
    expect(matchProject(p, { ...DEFAULT_SEARCH_PARAMS, minCompletion: '0' })?.project.id).toBe(p.id);
  });
});
