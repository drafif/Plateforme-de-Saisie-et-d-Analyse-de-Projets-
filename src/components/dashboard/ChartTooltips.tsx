/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatCurrencyTND } from '../../utils/formatCurrencyTND';

const tooltipStyle: React.CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.08)',
  padding: '8px 12px',
  fontFamily: 'inherit',
};

const titleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  color: '#0f172a',
  marginBottom: 4,
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

const labelStyle: React.CSSProperties = {
  fontSize: 13,
  color: '#475569',
};

const accentStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#4f46e5',
};

function dot(color: string) {
  return (
    <span
      style={{
        height: 8,
        width: 8,
        borderRadius: '50%',
        backgroundColor: color,
        flexShrink: 0,
        display: 'inline-block',
      }}
    />
  );
}

function tooltipCategoryLabel(entry: { name?: string; payload?: { name?: string } }): string {
  const fromRow = entry.payload?.name?.trim();
  if (fromRow) return fromRow;
  const seriesName = entry.name?.trim();
  if (seriesName && seriesName !== 'value') return seriesName;
  return 'Inconnu';
}

export function ProjectsCountTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (!active || !payload?.length || !payload[0]) return null;
  const entry = payload[0];
  const color = entry.payload?.fill || entry.color || '#6366f1';
  return (
    <div style={tooltipStyle}>
      <p style={titleStyle}>{tooltipCategoryLabel(entry)}</p>
      <div style={rowStyle}>
        {dot(color)}
        <span style={labelStyle}>
          {entry.payload?.sharePct !== undefined ? (
            <>
              <span style={accentStyle}>{entry.value ?? 0}</span>
              {' projet(s) · '}
              <span style={accentStyle}>{entry.payload.sharePct} %</span>
            </>
          ) : (
            <>
              Projets : <span style={accentStyle}>{entry.value ?? 0}</span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

export function BudgetTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (!active || !payload?.length || !payload[0]) return null;
  const entry = payload[0];
  const color = entry.payload?.fill || entry.color || '#3b82f6';
  return (
    <div style={tooltipStyle}>
      <p style={titleStyle}>{entry.name || 'Inconnu'}</p>
      <div style={rowStyle}>
        {dot(color)}
        <span style={labelStyle}>
          Budget : <span style={accentStyle}>{formatCurrencyTND(entry.value ?? 0)}</span>
        </span>
      </div>
    </div>
  );
}

export function BarColumnTooltip({
  active,
  payload,
  label: metricLabel = 'Valeur',
}: {
  active?: boolean;
  payload?: any[];
  label?: string;
}) {
  if (!active || !payload?.length || !payload[0]) return null;
  const entry = payload[0];
  const color = entry.payload?.fill || entry.color || '#6366f1';
  const value = entry.value ?? 0;
  return (
    <div style={tooltipStyle}>
      <p style={titleStyle}>{tooltipCategoryLabel(entry)}</p>
      <div style={rowStyle}>
        {dot(color)}
        <span style={labelStyle}>
          {metricLabel} :{' '}
          <span style={accentStyle}>
            {typeof value === 'number' ? value.toLocaleString('fr-TN') : value}
          </span>
        </span>
      </div>
    </div>
  );
}
