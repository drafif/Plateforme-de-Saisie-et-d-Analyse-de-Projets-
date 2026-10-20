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
  Tooltip
} from 'recharts';
import { SectorCountDatum } from '../../hooks/dashboard/computeSectorChartData';
import { COLORS_PALETTE } from './chartConstants';
import { ProjectsCountTooltip } from './ChartTooltips';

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

  return (
    <div className={heightClassName}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 20, right: 30, top: 10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis type="number" allowDecimals={false} stroke="#94a3b8" fontSize={10} />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            stroke="#94a3b8"
            fontSize={10}
            tickFormatter={(v) => (v.length > 22 ? `${v.substring(0, 20)}…` : v)}
          />
          <Tooltip content={<ProjectsCountTooltip />} labelFormatter={(label) => String(label)} />
          <Bar dataKey="value" name="Projets" fill={barFill} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
