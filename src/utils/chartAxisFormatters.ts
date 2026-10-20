/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Axe des graphiques matériels : évite « 0.5k » pour les petits montants. */
export function formatMaterialsValueAxisTick(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const abs = Math.abs(n);
  if (abs >= 10_000) return `${Math.round(n / 1000)}k`;
  if (abs >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(n));
}
