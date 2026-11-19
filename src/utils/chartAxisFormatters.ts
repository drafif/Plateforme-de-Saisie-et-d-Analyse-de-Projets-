/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Axe des graphiques matériels : évite « 0.5k » pour les petits montants. */
export function formatMaterialsValueAxisTick(value: number): string {
  return formatGenericValueAxisTick(value);
}

/**
 * Formateur générique pour les axes numériques des graphiques horizontaux.
 * - < 1 000      → valeur brute arrondie
 * - 1 000–999 999 → suffixe k (ex. 1.5k, 10k)
 * - ≥ 1 000 000  → suffixe M (ex. 150 M, 1.5 M)
 */
export function formatGenericValueAxisTick(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const abs = Math.abs(n);
  if (abs >= 1_000_000) {
    const m = n / 1_000_000;
    return `${parseFloat(m.toFixed(1))} M`;
  }
  if (abs >= 10_000) return `${Math.round(n / 1000)}k`;
  if (abs >= 1_000) return `${parseFloat((n / 1000).toFixed(1))}k`;
  return String(Math.round(n));
}
