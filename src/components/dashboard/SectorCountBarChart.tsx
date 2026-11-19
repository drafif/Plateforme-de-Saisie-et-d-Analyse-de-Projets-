/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SectorCountDatum } from '../../hooks/dashboard/computeSectorChartData';
import { COLORS_PALETTE } from './chartConstants';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';

interface SectorCountBarChartProps {
  data: SectorCountDatum[];
  barFill?: string;
  emptyMessage?: string;
}

export default function SectorCountBarChart({
  data,
  barFill = COLORS_PALETTE[6],
  emptyMessage = 'Aucune donnée.'
}: SectorCountBarChartProps) {
  if (data.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-20">{emptyMessage}</p>;
  }

  const items: MobileProgressBarItem[] = data.map((d) => ({
    name: d.name,
    value: d.value,
    formattedValue: String(d.value),
    color: barFill
  }));

  return <MobileProgressBarList items={items} emptyMessage={emptyMessage} />;
}
