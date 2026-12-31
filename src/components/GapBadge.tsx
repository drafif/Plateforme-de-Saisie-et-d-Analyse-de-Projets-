/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatGap } from '../utils/activityBeneficiaries';

/** Écart réel − prévu : ambre si négatif, vert si positif. */
export default function GapBadge({ value }: { value: number | null }) {
  const color = !value
    ? 'bg-slate-100 text-slate-600'
    : value < 0
      ? 'bg-amber-50 text-amber-800'
      : 'bg-emerald-50 text-emerald-800';
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded font-semibold whitespace-nowrap ${color}`}>
      {formatGap(value)}
    </span>
  );
}
