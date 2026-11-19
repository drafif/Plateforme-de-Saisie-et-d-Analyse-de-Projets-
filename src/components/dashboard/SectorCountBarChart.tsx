/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList
} from 'recharts';
import { SectorCountDatum } from '../../hooks/dashboard/computeSectorChartData';
import { yAxisWidthForCategoryLabels } from '../../utils/chartYAxisLayout';
import { COLORS_PALETTE } from './chartConstants';
import { ProjectsCountTooltip } from './ChartTooltips';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';

interface SectorCountBarChartProps {
  data: SectorCountDatum[];
  barFill?: string;
  emptyMessage?: string;
  heightClassName?: string;
}

export default function SectorCountBarChart({
  data,
  barFill = COLORS_PALETTE[6],
  emptyMessage = 'Aucune donnée.',
  heightClassName = 'h-80'
}: SectorCountBarChartProps) {
  if (data.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-20">{emptyMessage}</p>;
  }

  const yAxisWidth = yAxisWidthForCategoryLabels(data.map((d) => d.name));

  const mobileItems: MobileProgressBarItem[] = data.map((d) => ({
    name: d.name,
    value: d.value,
    formattedValue: String(d.value),
    color: barFill
  }));

  return (
    <>
      {/* Mobile */}
      <div className="md:hidden">
        <MobileProgressBarList items={mobileItems} emptyMessage={emptyMessage} />
      </div>

      {/* Desktop */}
      <div className={`hidden md:block ${heightClassName}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 4, right: 48, top: 10, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis type="number" allowDecimals={false} stroke="#94a3b8" fontSize={10} />
            <YAxis
              type="category"
              dataKey="name"
              width={yAxisWidth}
              stroke="#94a3b8"
              fontSize={10}
              tick={{ fill: '#64748b' }}
            />
            <Tooltip content={<ProjectsCountTooltip />} labelFormatter={(label) => String(label)} />
            <Bar dataKey="value" name="Nombre de projets" fill={barFill} radius={[0, 4, 4, 0]}>
              <LabelList dataKey="value" position="right" style={{ fontSize: 10, fill: '#475569' }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
