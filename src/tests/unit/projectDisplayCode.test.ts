/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { getProjectDisplayCode } from '../../projectDisplayCode';

describe('getProjectDisplayCode', () => {
  test('utilise displayCode quand présent', () => {
    expect(
      getProjectDisplayCode({
        id: '9fd69832-ff62-4cd7-be72-e60a1a01b032',
        displayCode: 'BILL-4',
      })
    ).toBe('BILL-4');
  });

  test('masque les UUID sans displayCode', () => {
    expect(
      getProjectDisplayCode({
        id: '9FD69832-FF62-4CD7-BE72-E60A1A01B032',
      })
    ).toBe('—');
  });

  test('conserve les anciens identifiants lisibles', () => {
    expect(getProjectDisplayCode({ id: 'bil-3' })).toBe('BIL-3');
  });
});
