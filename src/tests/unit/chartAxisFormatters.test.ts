/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { formatMaterialsValueAxisTick, formatGenericValueAxisTick } from '../../utils/chartAxisFormatters';

describe('formatMaterialsValueAxisTick', () => {
  it('shows raw values below 1000 TND', () => {
    expect(formatMaterialsValueAxisTick(500)).toBe('500');
    expect(formatMaterialsValueAxisTick(999)).toBe('999');
  });

  it('uses k suffix from 1000 TND', () => {
    expect(formatMaterialsValueAxisTick(1500)).toBe('1.5k');
    expect(formatMaterialsValueAxisTick(10000)).toBe('10k');
  });

  it('uses M suffix for values >= 1 000 000', () => {
    expect(formatMaterialsValueAxisTick(1_000_000)).toBe('1 M');
    expect(formatMaterialsValueAxisTick(150_000_000)).toBe('150 M');
    expect(formatMaterialsValueAxisTick(1_500_000)).toBe('1.5 M');
  });
});

describe('formatGenericValueAxisTick', () => {
  it('returns empty string for non-finite values', () => {
    expect(formatGenericValueAxisTick(NaN)).toBe('');
    expect(formatGenericValueAxisTick(Infinity)).toBe('');
  });

  it('rounds small values', () => {
    expect(formatGenericValueAxisTick(0)).toBe('0');
    expect(formatGenericValueAxisTick(999)).toBe('999');
  });

  it('uses k suffix between 1 000 and 999 999', () => {
    expect(formatGenericValueAxisTick(1000)).toBe('1k');
    expect(formatGenericValueAxisTick(2500)).toBe('2.5k');
    expect(formatGenericValueAxisTick(999_000)).toBe('999k');
  });

  it('uses M suffix from 1 000 000', () => {
    expect(formatGenericValueAxisTick(1_000_000)).toBe('1 M');
    expect(formatGenericValueAxisTick(300_000_000)).toBe('300 M');
    expect(formatGenericValueAxisTick(1_500_000)).toBe('1.5 M');
  });
});
