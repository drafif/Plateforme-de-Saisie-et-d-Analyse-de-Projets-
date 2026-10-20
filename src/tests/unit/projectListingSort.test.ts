/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { sortProjectListing, getProjectSortValue } from '../../hooks/dashboard/projectListingSort';
import { makeBilateralProject, makeMultilateralProject } from './fixtures/projects';

describe('projectListingSort', () => {
  test('tri budget TND décroissant', () => {
    const low = makeBilateralProject({ id: 'a', budgetTND: 100 });
    const high = makeMultilateralProject({ id: 'b', budgetTND: 5000 });
    const sorted = sortProjectListing([low, high], 'budgetTND', 'desc');
    expect(sorted.map((p) => p.id)).toEqual(['b', 'a']);
  });

  test('getProjectSortValue code utilise acronyme', () => {
    const p = makeBilateralProject({ acronym: 'ZZZ', name: 'Alpha' });
    expect(getProjectSortValue(p, 'code')).toBe('zzz');
  });
});
