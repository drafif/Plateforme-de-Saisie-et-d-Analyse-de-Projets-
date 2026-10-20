/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

type DashboardSectionVariant = 'common' | 'bilateral' | 'multilateral';

const VARIANT_CLASS: Record<DashboardSectionVariant, string> = {
  common: 'bg-slate-50/90 border-slate-200',
  bilateral: 'bg-blue-50/40 border-blue-100',
  multilateral: 'bg-violet-50/40 border-violet-100'
};

interface DashboardSectionShellProps {
  variant: DashboardSectionVariant;
  id?: string;
  children: React.ReactNode;
}

export default function DashboardSectionShell({
  variant,
  id,
  children
}: DashboardSectionShellProps) {
  return (
    <div
      id={id}
      className={`rounded-2xl border p-5 md:p-7 shadow-sm my-8 ${VARIANT_CLASS[variant]}`}
    >
      {children}
    </div>
  );
}
