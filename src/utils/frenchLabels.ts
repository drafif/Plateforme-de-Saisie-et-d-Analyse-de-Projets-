/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Libellé « N unité / N unités » (1 → singulier, sinon pluriel). */
export function formatFrenchCount(count: number, singular: string, plural: string): string {
  const n = Number(count);
  const safe = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  const label = safe === 1 ? singular : plural;
  return `${safe.toLocaleString('fr-TN')} ${label}`;
}
