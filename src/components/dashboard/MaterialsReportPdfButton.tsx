/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Printer } from 'lucide-react';

interface MaterialsReportPdfButtonProps {
  buttonId: string;
  onClick: () => void;
}

export default function MaterialsReportPdfButton({ buttonId, onClick }: MaterialsReportPdfButtonProps) {
  return (
    <button
      id={buttonId}
      onClick={onClick}
      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
      title="Générer le rapport de synthèse annuel/périodique des matériels"
      type="button"
    >
      <Printer className="h-4 w-4" />
      <span>Générer Rapport Matériels (PDF)</span>
    </button>
  );
}

export type MaterialsReportScope = 'all' | 'bilateral' | 'multilateral';
