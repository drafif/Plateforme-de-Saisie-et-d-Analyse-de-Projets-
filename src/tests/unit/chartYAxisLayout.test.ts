/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { yAxisWidthForCategoryLabels } from '../../utils/chartYAxisLayout';

describe('yAxisWidthForCategoryLabels', () => {
  it('returns min width for empty array', () => {
    expect(yAxisWidthForCategoryLabels([])).toBe(96);
  });

  it('respects minimum width for short labels', () => {
    expect(yAxisWidthForCategoryLabels(['A', 'B'])).toBe(96);
  });

  it('grows with label length', () => {
    const short = yAxisWidthForCategoryLabels(['abc']);
    const long = yAxisWidthForCategoryLabels(['A very long label that is quite wide']);
    expect(long).toBeGreaterThan(short);
  });

  it('caps at 190px maximum', () => {
    const veryLong = 'x'.repeat(200);
    expect(yAxisWidthForCategoryLabels([veryLong])).toBe(190);
  });

  it('respects custom min/max options', () => {
    expect(yAxisWidthForCategoryLabels(['abc'], { min: 50, max: 100 })).toBeGreaterThanOrEqual(50);
    expect(yAxisWidthForCategoryLabels(['x'.repeat(200)], { min: 50, max: 120 })).toBe(120);
  });
});
