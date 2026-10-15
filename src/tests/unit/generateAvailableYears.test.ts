/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  generateAvailableYears,
  yearToPeriodEnd,
  yearToPeriodStart,
} from '../../generateAvailableYears';
import type { Project } from '../../types';
import { makeBilateralProject, makeMultilateralProject } from './fixtures/projects';

function projectWithPeriod(startDate: string, endDate: string): Project {
  return makeBilateralProject({ startDate, endDate });
}

describe('generateAvailableYears', () => {
  test('retourne une liste vide sans projet', () => {
    expect(generateAvailableYears([])).toEqual([]);
  });

  test('retourne une seule année pour un projet contenu dans une année', () => {
    const projects = [projectWithPeriod('2025-01-01', '2025-12-31')];

    expect(generateAvailableYears(projects)).toEqual([2025]);
  });

  test('comble l’intervalle entre la première et la dernière année', () => {
    const projects = [projectWithPeriod('2023-06-01', '2026-03-31')];

    expect(generateAvailableYears(projects)).toEqual([2023, 2024, 2025, 2026]);
  });

  test('couvre l’union globale de plusieurs projets disjoints', () => {
    const projects = [
      projectWithPeriod('2020-01-01', '2020-12-31'),
      projectWithPeriod('2023-01-01', '2023-12-31'),
    ];

    expect(generateAvailableYears(projects)).toEqual([2020, 2021, 2022, 2023]);
  });

  test('ne produit aucun doublon', () => {
    const projects = [
      projectWithPeriod('2025-01-01', '2025-12-31'),
      projectWithPeriod('2025-03-01', '2025-06-30'),
    ];

    expect(generateAvailableYears(projects)).toEqual([2025]);
  });

  test('trie les années par ordre croissant', () => {
    const projects = [
      projectWithPeriod('2026-01-01', '2026-12-31'),
      projectWithPeriod('2024-01-01', '2024-12-31'),
    ];

    expect(generateAvailableYears(projects)).toEqual([2024, 2025, 2026]);
  });

  test('mélange projets bilatéraux et multilatéraux', () => {
    const projects: Project[] = [
      makeBilateralProject({ startDate: '2024-01-01', endDate: '2024-12-31' }),
      makeMultilateralProject({ startDate: '2026-01-01', endDate: '2026-12-31' }),
    ];

    expect(generateAvailableYears(projects)).toEqual([2024, 2025, 2026]);
  });

  test('ignore les dates vides', () => {
    const projects = [projectWithPeriod('2025-01-01', '')];

    expect(generateAvailableYears(projects)).toEqual([2025]);
  });

  test('retourne une liste vide si toutes les dates sont vides', () => {
    const projects = [projectWithPeriod('', '')];

    expect(generateAvailableYears(projects)).toEqual([]);
  });

  test('ignore les dates non analysables', () => {
    const projects = [projectWithPeriod('2025-01-01', 'pas-une-date')];

    expect(generateAvailableYears(projects)).toEqual([2025]);
  });

  test('gère une période inversée en bornant sur min et max', () => {
    const projects = [projectWithPeriod('2026-01-01', '2024-01-01')];

    expect(generateAvailableYears(projects)).toEqual([2024, 2025, 2026]);
  });

  test('accepte des dates ISO complètes avec heure', () => {
    const projects = [
      projectWithPeriod('2025-01-01T00:00:00.000Z', '2027-12-31T23:59:59.000Z'),
    ];

    expect(generateAvailableYears(projects)).toEqual([2025, 2026, 2027]);
  });
});

describe('yearToPeriodStart / yearToPeriodEnd', () => {
  test('convertit une année en bornes ISO inclusives', () => {
    expect(yearToPeriodStart(2025)).toBe('2025-01-01');
    expect(yearToPeriodEnd(2025)).toBe('2025-12-31');
  });

  test('retourne une chaîne vide pour « toutes les années »', () => {
    expect(yearToPeriodStart('')).toBe('');
    expect(yearToPeriodEnd('')).toBe('');
  });

  test('produit des bornes ordonnées', () => {
    expect(yearToPeriodStart(2025) < yearToPeriodEnd(2025)).toBe(true);
  });
});
