/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Printer } from 'lucide-react';
import { DashboardVisibility, Project } from '../../types';
import { isDashboardBlockVisible, isDashboardSectionVisible } from '../../dashboard/dashboardVisibilityCatalog';
import StickyFilters from './StickyFilters';
import CommonKPISection from './CommonKPISection';
import BilateralKPISection from './BilateralKPISection';
import MultilateralKPISection from './MultilateralKPISection';

interface DashboardAnalyticsProps {
  visibility: DashboardVisibility;
  projects: Project[];
  filteredByPeriodProjects: Project[];
  periodStart: string | null;
  periodEnd: string | null;
  periodStartYear: number | '';
  periodEndYear: number | '';
  availableYears: number[];
  endYearOptions: number[];
  onPeriodStartChange: (value: string) => void;
  onPeriodEndChange: (value: string) => void;
  onPresetAll: () => void;
  onPresetYear: (year: number) => void;
  isPresetActive: (startYear: number | '', endYear: number | '') => boolean;
  onGenerateMaterialsReportPdf: () => void;
}

export default function DashboardAnalytics({
  visibility,
  projects,
  filteredByPeriodProjects,
  periodStart,
  periodEnd,
  periodStartYear,
  periodEndYear,
  availableYears,
  endYearOptions,
  onPeriodStartChange,
  onPeriodEndChange,
  onPresetAll,
  onPresetYear,
  isPresetActive,
  onGenerateMaterialsReportPdf
}: DashboardAnalyticsProps) {
  const showCommonMaterialsPdf = isDashboardBlockVisible(visibility, 'common.materials');

  return (
    <>
      <StickyFilters
        periodStartYear={periodStartYear}
        periodEndYear={periodEndYear}
        availableYears={availableYears}
        endYearOptions={endYearOptions}
        activeProjectsCount={filteredByPeriodProjects.length}
        totalProjectsCount={projects.length}
        onPeriodStartChange={onPeriodStartChange}
        onPeriodEndChange={onPeriodEndChange}
        onPresetAll={onPresetAll}
        onPresetYear={onPresetYear}
        isPresetActive={isPresetActive}
      />

      <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-2" id="dashboard-analytics-root">
        {isDashboardSectionVisible(visibility, 'common') && (
          <CommonKPISection
            visibility={visibility}
            projects={filteredByPeriodProjects}
            periodStart={periodStart}
            periodEnd={periodEnd}
            materialsPdfAction={
              showCommonMaterialsPdf ? (
                <button
                  id="btn-report-materials-pdf"
                  onClick={onGenerateMaterialsReportPdf}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  title="Générer le rapport de synthèse annuel/périodique des matériels"
                  type="button"
                >
                  <Printer className="h-4 w-4" />
                  <span>Générer Rapport Matériels (PDF)</span>
                </button>
              ) : undefined
            }
          />
        )}

        {isDashboardSectionVisible(visibility, 'bilateral') && (
          <BilateralKPISection
            visibility={visibility}
            projects={filteredByPeriodProjects}
            periodStart={periodStart}
            periodEnd={periodEnd}
          />
        )}

        {isDashboardSectionVisible(visibility, 'multilateral') && (
          <MultilateralKPISection
            visibility={visibility}
            projects={filteredByPeriodProjects}
            periodStart={periodStart}
            periodEnd={periodEnd}
          />
        )}
      </div>
    </>
  );
}
