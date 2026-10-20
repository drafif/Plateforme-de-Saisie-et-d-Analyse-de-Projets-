/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { formatCurrencyTND, formatCurrencyTNDCompact } from '../../utils/formatCurrencyTND';

describe('formatCurrencyTNDCompact', () => {
  it('uses full format below 1000 TND', () => {
    expect(formatCurrencyTNDCompact(500)).toBe(formatCurrencyTND(500));
  });

  it('formats thousands and millions', () => {
    expect(formatCurrencyTNDCompact(1_500_000)).toContain('M TND');
    expect(formatCurrencyTNDCompact(850_000)).toContain('K TND');
  });
});
