/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function formatCurrencyTND(num: number): string {
  return new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency: 'TND',
    maximumFractionDigits: 0
  }).format(num);
}

/** Affichage compact pour cartes KPI (montant complet via title / valueTitle). */
export function formatCurrencyTNDCompact(num: number): string {
  const n = Number(num);
  if (!Number.isFinite(n)) return formatCurrencyTND(0);
  const abs = Math.abs(n);
  if (abs >= 1_000_000) {
    const millions = n / 1_000_000;
    const rounded =
      abs >= 10_000_000
        ? Math.round(millions)
        : Math.round(millions * 10) / 10;
    return `${rounded.toLocaleString('fr-FR')} M TND`;
  }
  if (abs >= 1_000) {
    const thousands = n / 1_000;
    const rounded = abs >= 10_000 ? Math.round(thousands) : Math.round(thousands * 10) / 10;
    return `${rounded.toLocaleString('fr-FR')} K TND`;
  }
  return formatCurrencyTND(n);
}
