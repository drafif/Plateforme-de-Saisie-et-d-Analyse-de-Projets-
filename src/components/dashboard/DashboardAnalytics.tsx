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
import BeneficiariesReportPdfButton from './BeneficiariesReportPdfButton';
import MaterialsReportPdfButton, { MaterialsReportScope } from './MaterialsReportPdfButton';
import type { BeneficiariesReportScope } from '../../utils/beneficiariesReportTemplate';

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
  onGenerateMaterialsReportPdf: (scope?: MaterialsReportScope) => void;
  onGenerateBeneficiariesReportPdf: (scope: BeneficiariesReportScope) => void;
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
  onGenerateMaterialsReportPdf,
  onGenerateBeneficiariesReportPdf
}: DashboardAnalyticsProps) {
  const showCommonMaterialsPdf = hasAnyVisibleKpiInBlock(visibility, 'common.materials');
  const showBilateralMaterialsPdf = hasAnyVisibleKpiInBlock(visibility, 'bilateral.materials');
  const showMultilateralMaterialsPdf = hasAnyVisibleKpiInBlock(visibility, 'multilateral.materials');

  const beneficiariesPdfAction = (scope: BeneficiariesReportScope) => (
    <BeneficiariesReportPdfButton
      buttonId={scope === 'all' ? 'btn-report-beneficiaries-pdf' : `btn-report-beneficiaries-pdf-${scope}`}
      onClick={() => onGenerateBeneficiariesReportPdf(scope)}
    />
  );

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
            beneficiariesPdfAction={beneficiariesPdfAction('all')}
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
            beneficiariesPdfAction={beneficiariesPdfAction('bilateral')}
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
            beneficiariesPdfAction={beneficiariesPdfAction('multilateral')}
          />
        )}
      </div>
    </>
  );
}
