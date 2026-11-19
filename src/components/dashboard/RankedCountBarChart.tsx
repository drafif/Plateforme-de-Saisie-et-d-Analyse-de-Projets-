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
  Cell,
  LabelList
} from 'recharts';
import { yAxisWidthForCategoryLabels } from '../../utils/chartYAxisLayout';
import { COLORS_PALETTE } from './chartConstants';
import { ProjectsCountTooltip } from './ChartTooltips';
import MobileProgressBarList, { MobileProgressBarItem } from './MobileProgressBarList';

export interface RankedCountDatum {
  name: string;
  value: number;
}

interface RankedCountBarChartProps {
  data: RankedCountDatum[];
  emptyMessage?: string;
  heightClassName?: string;
  barFill?: string;
  usePalette?: boolean;
}

export default function RankedCountBarChart({
  data,
  emptyMessage = 'Aucune donnée.',
  heightClassName = 'h-52',
  barFill = '#3b82f6',
  usePalette = false
}: RankedCountBarChartProps) {
  if (data.length === 0) {
    return (
      <p className="text-xs text-slate-400 text-center py-8">{emptyMessage}</p>
    );
  }

  const yAxisWidth = yAxisWidthForCategoryLabels(data.map((d) => d.name));

  const mobileItems: MobileProgressBarItem[] = data.map((d, index) => ({
    name: d.name,
    value: d.value,
    formattedValue: String(d.value),
    color: usePalette ? COLORS_PALETTE[index % COLORS_PALETTE.length] : barFill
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
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 4, right: 48, top: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis type="number" allowDecimals={false} fontSize={10} stroke="#94a3b8" />
            <YAxis
              type="category"
              dataKey="name"
              width={yAxisWidth}
              fontSize={10}
              stroke="#94a3b8"
              tick={{ fill: '#64748b' }}
            />
            <Tooltip content={<ProjectsCountTooltip />} labelFormatter={(label) => String(label)} />
            <Bar dataKey="value" name="Nombre de projets" radius={[0, 4, 4, 0]}>
              <LabelList dataKey="value" position="right" style={{ fontSize: 10, fill: '#475569' }} />
              {data.map((_, index) => (
                <Cell
                  key={`rank-${index}`}
                  fill={usePalette ? COLORS_PALETTE[index % COLORS_PALETTE.length] : barFill}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
