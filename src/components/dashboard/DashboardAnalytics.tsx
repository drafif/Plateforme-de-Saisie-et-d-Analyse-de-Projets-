/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DashboardVisibility, Project } from '../../types';
import { hasAnyVisibleKpiInBlock, isDashboardSectionVisible } from '../../dashboard/dashboardVisibilityCatalog';
import StickyFilters from './StickyFilters';
import CommonKPISection from './CommonKPISection';
import BilateralKPISection from './BilateralKPISection';
import MultilateralKPISection from './MultilateralKPISection';
import MaterialsReportPdfButton, { MaterialsReportScope } from './MaterialsReportPdfButton';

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
  onGenerateMaterialsReportPdf: (scope?: MaterialsReportScope) => void;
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
  const showCommonMaterialsPdf = hasAnyVisibleKpiInBlock(visibility, 'common.materials');
  const showBilateralMaterialsPdf = hasAnyVisibleKpiInBlock(visibility, 'bilateral.materials');
  const showMultilateralMaterialsPdf = hasAnyVisibleKpiInBlock(visibility, 'multilateral.materials');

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
                <MaterialsReportPdfButton
                  buttonId="btn-report-materials-pdf"
                  onClick={() => onGenerateMaterialsReportPdf('all')}
                />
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
            materialsPdfAction={
              showBilateralMaterialsPdf ? (
                <MaterialsReportPdfButton
                  buttonId="btn-report-materials-pdf-bilateral"
                  onClick={() => onGenerateMaterialsReportPdf('bilateral')}
                />
              ) : undefined
            }
          />
        )}

        {isDashboardSectionVisible(visibility, 'multilateral') && (
          <MultilateralKPISection
            visibility={visibility}
            projects={filteredByPeriodProjects}
            periodStart={periodStart}
            periodEnd={periodEnd}
            materialsPdfAction={
              showMultilateralMaterialsPdf ? (
                <MaterialsReportPdfButton
                  buttonId="btn-report-materials-pdf-multilateral"
                  onClick={() => onGenerateMaterialsReportPdf('multilateral')}
                />
              ) : undefined
            }
          />
        )}
      </div>
    </>
  );
}
