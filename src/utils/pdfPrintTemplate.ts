/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import pdfBannerAsset from '@/img/mjs-ban2.png';

/** URL absolue pour les assets affichés dans une fenêtre d'impression. */
export function resolvePrintAssetUrl(assetUrl: string): string {
  if (/^(https?:|data:)/i.test(assetUrl)) {
    return assetUrl;
  }
  const normalized = assetUrl.startsWith('/') ? assetUrl : `/${assetUrl}`;
  if (typeof window === 'undefined') {
    return normalized;
  }
  return new URL(normalized, window.location.origin).href;
}

/** Styles communs : format A4 et bannière pleine largeur utile. */
export const PDF_PRINT_PAGE_STYLES = `
  @page {
    size: A4 portrait;
    margin: 10mm 8mm 12mm 8mm;
  }
  .pdf-print-banner {
    width: 100%;
    margin: 0 0 14px 0;
    padding: 0;
    border: none;
    display: block;
    page-break-inside: avoid;
    page-break-after: avoid;
  }
  .pdf-print-banner__img {
    width: 100%;
    max-width: 100%;
    height: auto;
    display: block;
    object-fit: contain;
  }
  @media print {
    .pdf-print-banner {
      width: 100%;
    }
    .pdf-print-banner__img {
      width: 100%;
      max-width: 100%;
      height: auto;
    }
  }
`;

export function pdfPrintBannerHtml(): string {
  const src = resolvePrintAssetUrl(pdfBannerAsset);
  return `<header class="pdf-print-banner" aria-label="En-tête institutionnel">
  <img src="${src}" alt="" class="pdf-print-banner__img" />
</header>`;
}
