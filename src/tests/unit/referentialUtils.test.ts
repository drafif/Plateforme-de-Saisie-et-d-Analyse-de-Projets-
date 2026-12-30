/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { addReferentialValue, isReferentialValueAccepted } from '../../referentialUtils';
import type { AdminSettings } from '../../types';
import { DEFAULT_DASHBOARD_VISIBILITY } from '../../dashboard/dashboardVisibilityCatalog';

function settings(overrides: Partial<AdminSettings> = {}): AdminSettings {
  return {
    bilateralTypes: ['Coopération Technique'],
    bilateralDomains: ['Santé Publique', 'Agriculture Durable'],
    multilateralTypes: ['Programme'],
    multilateralTargetGroups: ['Jeunes Diplômés'],
    budgetCurrencies: ['EUR', 'USD'],
    tunisianPartners: [],
    foreignPartners: [],
    implementationPartners: [],
    financialPartners: [],
    projectManagers: [],
    contactNames: [],
    responsibleDepartments: [],
    multilateralEmails: [],
    materialBeneficiaries: [],
    dashboardVisibility: DEFAULT_DASHBOARD_VISIBILITY,
    ...overrides,
  };
}

describe('addReferentialValue — cas nominaux', () => {
  test('ajoute une valeur en fin de liste', () => {
    const result = addReferentialValue(settings(), 'bilateralDomains', 'Eau');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.settings.bilateralDomains).toEqual([
        'Santé Publique',
        'Agriculture Durable',
        'Eau',
      ]);
    }
  });

  test('renvoie la valeur normalisée (espaces retirés)', () => {
    const result = addReferentialValue(settings(), 'bilateralTypes', '  Nouveau  ');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value).toBe('Nouveau');
      expect(result.settings.bilateralTypes).toContain('Nouveau');
    }
  });

  test('ne modifie pas les autres référentiels', () => {
    const initial = settings();
    const result = addReferentialValue(initial, 'bilateralDomains', 'Eau');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.settings.bilateralTypes).toBe(initial.bilateralTypes);
      expect(result.settings.multilateralTypes).toBe(initial.multilateralTypes);
    }
  });

  test('ne mute pas l’objet de configuration d’origine', () => {
    const initial = settings();

    addReferentialValue(initial, 'bilateralDomains', 'Eau');

    expect(initial.bilateralDomains).toEqual([
      'Santé Publique',
      'Agriculture Durable',
    ]);
  });

  test('alimente un référentiel initialement vide', () => {
    const result = addReferentialValue(
      settings({ multilateralTargetGroups: [] }),
      'multilateralTargetGroups',
      'PME'
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.settings.multilateralTargetGroups).toEqual(['PME']);
    }
  });
});

describe('addReferentialValue — valeurs refusées', () => {
  test.each(['', '   ', '\t', '\n'])('refuse la valeur vide %j', (value) => {
    const result = addReferentialValue(settings(), 'bilateralTypes', value);

    expect(result).toEqual({
      success: false,
      error: 'La valeur ne peut pas être vide.',
    });
  });

  test('réutilise silencieusement un doublon exact (wasExisting)', () => {
    const result = addReferentialValue(settings(), 'bilateralDomains', 'Santé Publique');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.wasExisting).toBe(true);
      expect(result.value).toBe('Santé Publique');
    }
  });

  test('réutilise silencieusement un doublon insensible à la casse', () => {
    const result = addReferentialValue(settings(), 'bilateralDomains', 'santé publique');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.wasExisting).toBe(true);
    }
  });

  test('réutilise silencieusement un doublon entouré d’espaces', () => {
    const result = addReferentialValue(settings(), 'bilateralDomains', '  Santé Publique  ');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.wasExisting).toBe(true);
    }
  });

  test('autorise une valeur proche mais distincte', () => {
    const result = addReferentialValue(
      settings(),
      'bilateralDomains',
      'Santé Publique Régionale'
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.wasExisting).toBe(false);
    }
  });

  test('traite identiquement les variantes avec/sans accents (clé canonique)', () => {
    const result = addReferentialValue(settings(), 'bilateralDomains', 'Sante Publique');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.wasExisting).toBe(true); // canoniquement identique à "Santé Publique"
    }
  });
});

describe('isReferentialValueAccepted', () => {
  test.each([
    ['référentiel vide', [], 'X', undefined, true],
    ['valeur présente', ['AAA'], 'AAA', undefined, true],
    ['valeur inchangée hors liste', ['AAA'], 'GIZ', 'GIZ', true],
    ['nouvelle valeur hors liste', ['AAA'], 'Autre', 'GIZ', false],
    ['création hors liste', ['AAA'], 'GIZ', undefined, false],
  ])('%s', (_label, list, value, original, expected) => {
    expect(isReferentialValueAccepted(list as string[], value, original)).toBe(expected);
  });
});
