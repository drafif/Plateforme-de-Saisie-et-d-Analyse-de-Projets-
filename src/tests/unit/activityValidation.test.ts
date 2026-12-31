/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  createActivityDraft,
  getActivityFieldErrors,
  summarizeActivityErrors,
} from '../../utils/activityValidation';

const project = { startDate: '2025-01-01', endDate: '2099-12-31' };
const draft = (patch = {}) => ({ ...createActivityDraft(1), label: 'Atelier', ...patch });
const fields = (patch = {}) => Object.keys(getActivityFieldErrors(draft(patch), project)).sort();

describe('getActivityFieldErrors', () => {
  test('planifiée : seul le libellé est obligatoire', () => {
    expect(fields()).toEqual([]);
    expect(fields({ label: ' ' })).toEqual(['label']);
  });

  test('planifiée : prévu positif pour chaque type listé', () => {
    expect(fields({ beneficiaries: [{ label: 'jeune', planned: null, actual: null }] })).toEqual(['beneficiaries']);
    expect(fields({ beneficiaries: [{ label: 'jeune', planned: 5, actual: null }] })).toEqual([]);
  });

  test('réalisée : dates, résultat et réels obligatoires', () => {
    const beneficiaries = [{ label: 'jeune', planned: 5, actual: null }];
    expect(fields({ status: 'réalisée', beneficiaries })).toEqual([
      'beneficiaries', 'endDate', 'result', 'startDate',
    ]);
    expect(fields({
      status: 'réalisée',
      startDate: '2025-02-01',
      endDate: '2025-03-01',
      result: 'fait',
      beneficiaries: [{ label: 'jeune', planned: 5, actual: 0 }],
    })).toEqual([]);
  });

  test('fin future refusée seulement si réalisée', () => {
    const dates = { startDate: '2025-02-01', endDate: '2098-01-01', result: 'fait' };
    expect(fields(dates)).toEqual([]);
    expect(fields({ ...dates, status: 'réalisée' })).toEqual(['endDate']);
  });

  test('chaque date reste dans la période du projet', () => {
    expect(fields({ endDate: '2100-01-01' })).toEqual(['endDate']);
    expect(fields({ startDate: '2024-12-31' })).toEqual(['startDate']);
    expect(fields({ startDate: '2025-03-01', endDate: '2025-02-01' })).toEqual(['endDate']);
  });
});

test('summarizeActivityErrors cite les activités à corriger', () => {
  expect(summarizeActivityErrors([draft()], project)).toBeNull();
  expect(summarizeActivityErrors([draft(), draft({ index: 2, label: '' })], project)).toContain('n° 2');
});
