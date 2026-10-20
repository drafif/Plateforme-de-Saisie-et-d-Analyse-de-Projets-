/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { computeMaterialsStats } from '../../hooks/dashboard/computeMaterialsStats';
import { getMaterialsDonorSource } from '../../hooks/dashboard/projectMetrics';
import {
  makeBilateralProject,
  makeMultilateralProject,
  makeMaterial,
} from './fixtures/projects';

describe('getMaterialsDonorSource', () => {
  test('bilatéral : pays, pas partenaire étranger', () => {
    const p = makeBilateralProject({
      country: 'France',
      foreignPartner: 'AFD',
    });
    expect(getMaterialsDonorSource(p)).toBe('France');
  });

  test('multilatéral : partenaire de mise en œuvre, pas bailleur financier', () => {
    const p = makeMultilateralProject({
      implementationPartner: 'Ministère X',
      financialPartner: 'Banque Mondiale',
    });
    expect(getMaterialsDonorSource(p)).toBe('Ministère X');
  });
});

describe('computeMaterialsStats — agrégation par bailleur / source', () => {
  test('donorData et détail utilisent country et implementationPartner', () => {
    const bilateral = makeBilateralProject({
      country: 'Allemagne',
      foreignPartner: 'GIZ',
      materials: [makeMaterial({ id: 'm-b', quantity: 2, price: 1000 })],
    });
    const multilateral = makeMultilateralProject({
      implementationPartner: 'ANPE',
      financialPartner: 'BEI',
      materials: [makeMaterial({ id: 'm-m', quantity: 3, price: 500 })],
    });

    const stats = computeMaterialsStats([bilateral, multilateral]);

    expect(stats.donorData).toEqual(
      expect.arrayContaining([
        { name: 'Allemagne', value: 2000 },
        { name: 'ANPE', value: 1500 },
      ])
    );
    expect(stats.donorData.some((d) => d.name === 'GIZ')).toBe(false);
    expect(stats.donorData.some((d) => d.name === 'BEI')).toBe(false);

    expect(stats.allMaterialsDetailed).toHaveLength(2);
    expect(stats.allMaterialsDetailed.find((m) => m.id === 'm-b')?.donor).toBe('Allemagne');
    expect(stats.allMaterialsDetailed.find((m) => m.id === 'm-m')?.donor).toBe('ANPE');
  });
});
