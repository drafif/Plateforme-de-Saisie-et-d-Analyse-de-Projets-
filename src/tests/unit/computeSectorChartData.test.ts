/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  computeBilateralDomainChartData,
  computeMultilateralTypeChartData
} from '../../hooks/dashboard/computeSectorChartData';
import { Project } from '../../types';

describe('computeSectorChartData', () => {
  it('splits bilateral domains and multilateral types', () => {
    const projects = [
      {
        id: 'b1',
        type: 'bilateral',
        domains: ['Sport', 'Culture'],
        projectType: 'X'
      },
      {
        id: 'm1',
        type: 'multilateral',
        domains: [],
        projectType: 'Santé'
      }
    ] as Project[];

    const bil = computeBilateralDomainChartData(projects);
    expect(bil.find((d) => d.name === 'Sport')?.value).toBe(1);
    expect(bil.find((d) => d.name === 'Culture')?.value).toBe(1);

    const mul = computeMultilateralTypeChartData(projects);
    expect(mul).toEqual([{ name: 'Santé', value: 1 }]);
  });
});
