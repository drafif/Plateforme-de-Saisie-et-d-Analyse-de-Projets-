/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { COLORS_PALETTE } from './chartConstants';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';

export interface RankedCountDatum {
  name: string;
  value: number;
}

interface RankedCountBarChartProps {
  data: RankedCountDatum[];
  emptyMessage?: string;
  barFill?: string;
  usePalette?: boolean;
}

export default function RankedCountBarChart({
  data,
  emptyMessage = 'Aucune donnée.',
  barFill = '#3b82f6',
  usePalette = false
}: RankedCountBarChartProps) {
  if (data.length === 0) {
    return (
      <p className="text-xs text-slate-400 text-center py-8">{emptyMessage}</p>
    );
  }

  const items: MobileProgressBarItem[] = data.map((d, index) => ({
    name: d.name,
    value: d.value,
    formattedValue: String(d.value),
    color: usePalette ? COLORS_PALETTE[index % COLORS_PALETTE.length] : barFill
  }));

  return <MobileProgressBarList items={items} emptyMessage={emptyMessage} />;
}
