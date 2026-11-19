/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Cell,
  LabelList,
  Tooltip
} from 'recharts';
import { COLORS_PALETTE } from '../dashboard/chartConstants';

export interface VerticalPillBarChartDataPoint {
  name: string;
  value: number;
}

interface CustomXAxisTickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  availableWidth?: number;
}

/** Coupe un libellé en 2 lignes max, en respectant une largeur max en caractères. */
export function splitLabel(label: string, maxCharsPerLine = 12): [string, string] {
  if (label.length <= maxCharsPerLine) return [label, ''];
  // Chercher un espace proche du milieu
  const mid = Math.floor(label.length / 2);
  let splitPos = -1;
  for (let r = 0; r <= mid; r++) {
    if (label[mid - r] === ' ') { splitPos = mid - r; break; }
    if (label[mid + r] === ' ') { splitPos = mid + r; break; }
  }
  if (splitPos === -1) {
    // Pas d'espace : couper brutalement avec ellipse sur la 2e ligne
    const line1 = label.slice(0, maxCharsPerLine);
    const rest = label.slice(maxCharsPerLine);
    const line2 = rest.length > maxCharsPerLine ? rest.slice(0, maxCharsPerLine - 1) + '…' : rest;
    return [line1, line2];
  }
  const line1 = label.slice(0, splitPos).trim();
  const line2 = label.slice(splitPos + 1).trim();
  const truncLine2 = line2.length > maxCharsPerLine ? line2.slice(0, maxCharsPerLine - 1) + '…' : line2;
  return [line1, truncLine2];
}

function CustomXAxisTick({ x = 0, y = 0, payload, availableWidth = 60 }: CustomXAxisTickProps) {
  if (!payload?.value) return null;
  const maxChars = Math.max(6, Math.floor(availableWidth / 7));
  const [line1, line2] = splitLabel(String(payload.value), maxChars);
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={14}
        textAnchor="middle"
        fill="#475569"
        fontSize={11}
        fontWeight={500}
      >
        {line1}
      </text>
      {line2 && (
        <text
          x={0}
          y={0}
          dy={28}
          textAnchor="middle"
          fill="#475569"
          fontSize={11}
          fontWeight={500}
        >
          {line2}
        </text>
      )}
    </g>
  );
}

export function needsHorizontalScroll(itemCount: number, minBarWidth: number, containerWidth: number): boolean {
  return itemCount * minBarWidth > containerWidth;
}

interface VerticalPillBarChartProps {
  data: VerticalPillBarChartDataPoint[];
  tooltipLabel?: string;
  tooltipContent?: React.ReactElement;
  barColor?: string | ((index: number) => string);
  height?: number;
  emptyMessage?: string;
  /** Largeur minimale par barre avant défilement horizontal (défaut 72) */
  minBarWidth?: number;
}

export default function VerticalPillBarChart({
  data,
  tooltipLabel,
  tooltipContent,
  barColor,
  height = 220,
  emptyMessage = 'Aucune donnée.',
  minBarWidth = 72
}: VerticalPillBarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(640);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerWidth(el.getBoundingClientRect().width);
    const obs = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center border border-dashed border-slate-200 rounded-lg"
        style={{ height }}
      >
        <span className="text-xs text-slate-400">{emptyMessage}</span>
      </div>
    );
  }

  const scroll = needsHorizontalScroll(data.length, minBarWidth, containerWidth);
  const chartWidth = scroll ? data.length * minBarWidth : containerWidth;

  const getColor = (i: number): string => {
    if (!barColor) return COLORS_PALETTE[i % COLORS_PALETTE.length];
    if (typeof barColor === 'string') return barColor;
    return barColor(i);
  };

  const xAxisHeight = 44;
  const margin = { top: 24, right: 16, left: 16, bottom: 4 };

  const resolvedTooltip = tooltipContent ?? (
    tooltipLabel ? <DefaultTooltip label={tooltipLabel} /> : undefined
  );

  const barChart = (
    <BarChart
      width={scroll ? chartWidth : undefined}
      height={scroll ? height : undefined}
      data={data}
      margin={margin}
    >
      <XAxis
        dataKey="name"
        axisLine={false}
        tickLine={false}
        interval={0}
        height={xAxisHeight}
        tick={(props) => (
          <CustomXAxisTick {...props} availableWidth={scroll ? minBarWidth : undefined} />
        )}
      />
      {resolvedTooltip && <Tooltip content={resolvedTooltip} cursor={false} />}
      <Bar
        dataKey="value"
        maxBarSize={28}
        background={{ fill: '#f1f5f9', radius: 999 }}
        radius={[999, 999, 999, 999]}
      >
        {data.map((_, i) => (
          <Cell key={`vpbc-${i}`} fill={getColor(i)} />
        ))}
        <LabelList
          dataKey="value"
          position="top"
          style={{ fontSize: 11, fontWeight: 600, fill: '#475569' }}
        />
      </Bar>
    </BarChart>
  );

  return (
    <div ref={containerRef} style={{ height }}>
      {scroll ? (
        <div className="overflow-x-auto h-full" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
          <div style={{ width: chartWidth, height: '100%' }}>
            {barChart}
          </div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          {barChart}
        </ResponsiveContainer>
      )}
    </div>
  );
}

// Tooltip minimal réutilisable quand seul un libellé suffit
function DefaultTooltip({
  label,
  active,
  payload
}: {
  label: string;
  active?: boolean;
  payload?: { value?: number }[];
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs">
      <span className="font-semibold text-slate-700">{label} : </span>
      <span className="text-slate-900">{payload[0]?.value?.toLocaleString('fr-TN')}</span>
    </div>
  );
}
