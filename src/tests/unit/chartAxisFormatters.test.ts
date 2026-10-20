/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { formatMaterialsValueAxisTick } from '../../utils/chartAxisFormatters';

describe('formatMaterialsValueAxisTick', () => {
  it('shows raw values below 1000 TND', () => {
    expect(formatMaterialsValueAxisTick(500)).toBe('500');
    expect(formatMaterialsValueAxisTick(999)).toBe('999');
  });

  it('uses k suffix from 1000 TND', () => {
    expect(formatMaterialsValueAxisTick(1500)).toBe('1.5k');
    expect(formatMaterialsValueAxisTick(10000)).toBe('10k');
  });
});
