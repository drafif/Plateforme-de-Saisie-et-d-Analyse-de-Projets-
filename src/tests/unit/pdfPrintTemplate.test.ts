/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  pdfPrintBannerHtml,
  PDF_PRINT_PAGE_STYLES,
  resolvePrintAssetUrl,
} from '../../utils/pdfPrintTemplate';

describe('pdfPrintTemplate', () => {
  test('resolvePrintAssetUrl produit une URL absolue', () => {
    expect(resolvePrintAssetUrl('/assets/banner.png')).toBe(
      `${window.location.origin}/assets/banner.png`
    );
  });

  test('pdfPrintBannerHtml inclut la bannière pleine largeur', () => {
    const html = pdfPrintBannerHtml();
    expect(html).toContain('pdf-print-banner__img');
    expect(PDF_PRINT_PAGE_STYLES).toContain('size: A4');
    expect(html).toMatch(/src="[^"]+"/);
  });
});
