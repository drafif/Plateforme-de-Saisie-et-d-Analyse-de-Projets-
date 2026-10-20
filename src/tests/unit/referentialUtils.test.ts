/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { addReferentialValue } from '../../referentialUtils';
import type { AdminSettings } from '../../types';
import { DEFAULT_DASHBOARD_VISIBILITY } from '../../dashboard/dashboardVisibilityCatalog';

function settings(overrides: Partial<AdminSettings> = {}): AdminSettings {
  return {
    bilateralTypes: ['Coopération Technique'],
    bilateralDomains: ['Santé Publique', 'Agriculture Durable'],
    multilateralTypes: ['Programme'],
    multilateralTargetGroups: ['Jeunes Diplômés'],
    budgetCurrencies: ['EUR', 'USD'],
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

  test('refuse un doublon exact', () => {
    const result = addReferentialValue(
      settings(),
      'bilateralDomains',
      'Santé Publique'
    );

    expect(result).toEqual({
      success: false,
      error: 'Cette valeur existe déjà dans la liste.',
    });
  });

  test('refuse un doublon insensible à la casse', () => {
    const result = addReferentialValue(
      settings(),
      'bilateralDomains',
      'santé publique'
    );

    expect(result.success).toBe(false);
  });

  test('refuse un doublon entouré d’espaces', () => {
    const result = addReferentialValue(
      settings(),
      'bilateralDomains',
      '  Santé Publique  '
    );

    expect(result.success).toBe(false);
  });

  test('autorise une valeur proche mais distincte', () => {
    const result = addReferentialValue(
      settings(),
      'bilateralDomains',
      'Santé Publique Régionale'
    );

    expect(result.success).toBe(true);
  });

  test('distingue des valeurs ne différant que par les accents', () => {
    const result = addReferentialValue(settings(), 'bilateralDomains', 'Sante Publique');

    expect(result.success).toBe(true);
  });
});
