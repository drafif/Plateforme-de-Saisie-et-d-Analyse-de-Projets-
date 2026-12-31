/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { expect, test } from 'vitest';
import { getActivityTotals } from '../../utils/activityBeneficiaries';

test('totaux d’une activité : l’écart ignore les types sans prévu connu', () => {
  expect(
    getActivityTotals([
      { label: 'jeune', planned: 100, actual: 90 },
      { label: 'coach', planned: 0, actual: 4 },
      { label: 'animateur', planned: null, actual: 7 },
    ])
  ).toEqual({ planned: 100, actual: 101, gap: -6 });
});

test('totaux d’une activité planifiée ou vide', () => {
  expect(getActivityTotals([{ label: 'jeune', planned: 5, actual: null }])).toEqual({
    planned: 5,
    actual: null,
    gap: null,
  });
  expect(getActivityTotals([])).toEqual({ planned: null, actual: null, gap: null });
});
