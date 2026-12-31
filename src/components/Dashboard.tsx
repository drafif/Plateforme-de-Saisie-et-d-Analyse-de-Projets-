/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Project, ProjectBilateral, ProjectMultilateral, ActivityBilateral, ActivityMultilateral, AuditLogEntry, User, DashboardVisibility } from '../types';
import { mergeDashboardVisibility } from '../dashboard/dashboardVisibilityCatalog';
import { getActivityBeneficiaries } from '../data';
import { computeMaterialsStats } from '../hooks/dashboard/computeMaterialsStats';
import { computeBeneficiariesReport } from '../hooks/dashboard/computeBeneficiariesReport';
import DashboardAnalytics from './dashboard/DashboardAnalytics';
import type { MaterialsReportScope } from './dashboard/MaterialsReportPdfButton';
import type { DashboardTypeFilter } from './dashboard/StickyFilters';
import { generateAvailableYears, yearToPeriodStart, yearToPeriodEnd } from '../generateAvailableYears';
import {
  getProjectLabel,
  buildProjectPdfExportDescription,
  buildCsvExportDescription,
  buildMaterialsPdfExportDescription,
  buildBeneficiariesPdfExportDescription,
  buildListingPdfExportDescription
} from '../auditLog';
import {
  BENEFICIARIES_REPORT_SCOPE_LABELS,
  buildBeneficiariesReportHtml,
  escapeHtml,
  type BeneficiariesReportScope
} from '../utils/beneficiariesReportTemplate';
import {
  formatActivityPeriod,
  formatBeneficiaryLine,
  formatHeadcount,
  getBeneficiaryGap
} from '../utils/activityBeneficiaries';
import GapBadge from './GapBadge';
import { PDF_PRINT_PAGE_STYLES, pdfPrintBannerHtml } from '../utils/pdfPrintTemplate';
import {
  matchProject,
  hasActiveAdvancedCriteria,
  type SearchParams
} from './AdvancedSearch';
import { getProjectCompletionRate } from '../hooks/dashboard/projectMetrics';
import { getProjectListingPartnerLines } from '../hooks/dashboard/projectListingPartners';
import {
  sortProjectListing,
  type ListingSortField,
  type SortOrder
} from '../hooks/dashboard/projectListingSort';
import { getProjectDisplayCode } from '../projectDisplayCode';
import { formatCurrencyTND, formatCurrencyTNDCompact } from '../utils/formatCurrencyTND';
import ProjectActivityLog from './ProjectActivityLog';
import {
  Milestone, Calendar, Mail, Download,
  Trash2, Eye, Filter, ArrowUpDown, ChevronRight, X, AlertCircle, Edit2, Printer, History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  projects: Project[];
  onDeleteProject: (id: string) => void;
  onEditProject: (project: Project) => void;
  preOpenProjectId?: string | null;
  onPreOpenConsumed?: () => void;
  scrollToList?: boolean;
  onScrollToListConsumed?: () => void;
  currentUser: User;
  auditRefreshKey?: number;
  onRecordAudit: (partial: Omit<AuditLogEntry, 'id' | 'timestamp' | 'userId' | 'userDisplayName'>) => void;
  dashboardVisibility: DashboardVisibility;
  searchParams: SearchParams;
  onSearchParamsChange: (params: SearchParams) => void;
  onOpenAdvancedSearch: () => void;
}

export default function Dashboard({
  projects,
  onDeleteProject,
  onEditProject,
  preOpenProjectId,
  onPreOpenConsumed,
  scrollToList = false,
  onScrollToListConsumed,
  currentUser,
  auditRefreshKey,
  onRecordAudit,
  dashboardVisibility,
  searchParams,
  onSearchParamsChange,
  onOpenAdvancedSearch
}: DashboardProps) {
  const visibility = useMemo(
    () => mergeDashboardVisibility(dashboardVisibility),
    [dashboardVisibility]
  );
  // Filters & State
  const [listingTypeFilter, setListingTypeFilter] = useState<DashboardTypeFilter>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [drawerTab, setDrawerTab] = useState<'fiche' | 'historique'>('fiche');

  useEffect(() => {
    if (!preOpenProjectId) return;
    const project = projects.find((p) => p.id === preOpenProjectId);
    if (project) {
      setSelectedProject(project);
      setDrawerTab('fiche');
    }
    onPreOpenConsumed?.();
  }, [preOpenProjectId, projects, onPreOpenConsumed]);

  const listingRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scrollToList) return;
    listingRef.current?.scrollIntoView({ block: 'start' });
    onScrollToListConsumed?.();
  }, [scrollToList, onScrollToListConsumed]);

  useEffect(() => {
    if (selectedProject) {
      setDrawerTab('fiche');
    }
  }, [selectedProject?.id]);

  // New Period/Date Filters (pour les KPI et la liste globale)
  const [periodStartYear, setPeriodStartYear] = useState<number | ''>('');
  const [periodEndYear, setPeriodEndYear] = useState<number | ''>('');

  const availableYears = useMemo(() => generateAvailableYears(projects), [projects]);

  const periodStart = yearToPeriodStart(periodStartYear);
  const periodEnd = yearToPeriodEnd(periodEndYear);

  const endYearOptions = useMemo(() => {
    if (periodStartYear === '') return availableYears;
    return availableYears.filter((y) => y >= periodStartYear);
  }, [availableYears, periodStartYear]);

  const handlePeriodStartYearChange = (value: string) => {
    const year = value === '' ? '' : Number(value);
    setPeriodStartYear(year);
    if (year !== '' && periodEndYear !== '' && periodEndYear < year) {
      setPeriodEndYear(year);
    }
  };

  const handlePeriodEndYearChange = (value: string) => {
    const year = value === '' ? '' : Number(value);
    if (year !== '' && periodStartYear !== '' && year < periodStartYear) {
      return;
    }
    setPeriodEndYear(year);
  };

  const listingSearchParams = useMemo(
    () => ({ ...searchParams, text: '' }),
    [searchParams]
  );

  const clearAdvancedCriteria = () => {
    onSearchParamsChange({
      ...searchParams,
      minBudget: '',
      maxBudget: '',
      periodStart: '',
      periodEnd: '',
      minCompletion: ''
    });
  };

  // Sort state
  const [sortBy, setSortBy] = useState<ListingSortField>('code');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // Filter core list of projects by date period (intersection check)
  const filteredByPeriodProjects = useMemo(() => {
    return projects.filter((p) => {
      // If a project's active interval doesn't touch the selected period at all, filter it out
      if (periodStart && p.endDate && p.endDate < periodStart) {
        return false;
      }
      if (periodEnd && p.startDate && p.startDate > periodEnd) {
        return false;
      }
      return true;
    });
  }, [projects, periodStart, periodEnd]);

  const filteredProjects = useMemo(() => {
    const matched = filteredByPeriodProjects
      .filter((p) => listingTypeFilter === 'all' || p.type === listingTypeFilter)
      .map((p) => matchProject(p, listingSearchParams))
      .filter((r): r is NonNullable<ReturnType<typeof matchProject>> => r !== null)
      .map((r) => r.project);
    return sortProjectListing(matched, sortBy, sortOrder);
  }, [filteredByPeriodProjects, listingTypeFilter, listingSearchParams, sortBy, sortOrder]);

  const requestSort = (field: ListingSortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getPeriodDisplayLabel = () =>
    !periodStartYear && !periodEndYear
      ? 'Toutes les données cataloguées'
      : periodStartYear === periodEndYear && periodStartYear !== ''
        ? `Année ${periodStartYear}`
        : `Période de ${periodStartYear || '…'} à ${periodEndYear || '…'}`;

  const renderSortableHeader = (field: ListingSortField, label: string) => (
    <th
      className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
      onClick={() => requestSort(field)}
    >
      <span className="flex items-center gap-1">
        {label}
        <ArrowUpDown className={`h-3 w-3 font-semibold ${sortBy === field ? 'text-indigo-600' : ''}`} />
      </span>
    </th>
  );

  // Real Integration - Download dynamic excel-styled CSV reporting of matching projects
  const handleExportCSV = () => {
    if (filteredProjects.length === 0) {
      alert("Aucun projet ne correspond aux filtres actifs pour l'export.");
      return;
    }

    const headers = [
      'Code Projet', 'Type', 'Acronyme', 'Nom Complet', 'Programme', 'Type Projet',
      'Localisation / Continent', 'Détails Géo / Pays', 'Partenaire (ligne 1)',
      'Partenaire (ligne 2)', 'Budget TND', 'Budget Devise', 'Devise Symbol',
      'Chef Projet / Responsable', 'E-mail', 'Taux de réalisation (%)',
      'Nb Activités', 'Durée Calculée', 'Date Début', 'Date Fin',
      'Bénéficiaires du matériel'
    ];

    const rows = filteredProjects.map((p) => {
      const isBilateral = p.type === 'bilateral';
      const partners = getProjectListingPartnerLines(p);
      return [
        getProjectDisplayCode(p),
        p.type.toUpperCase(),
        p.acronym || '',
        p.name || '',
        isBilateral ? '' : (p.programName || ''),
        p.projectType,
        isBilateral ? p.continent : p.localizationType.toUpperCase(),
        isBilateral ? p.country : (p.localizationType === 'local' ? `${p.governorate} / ${p.delegation} / ${p.municipality}` : 'National'),
        partners.line1,
        partners.line2,
        p.budgetTND || '',
        p.budgetDevise || '',
        p.budgetCurrencySymbol || '',
        isBilateral ? '' : `${p.projectManager} (${p.responsibleDepartment})`,
        isBilateral ? '' : p.email,
        isBilateral ? '' : `${p.completionPercentage}%`,
        p.activities.length,
        p.durationString,
        p.startDate,
        p.endDate,
        [...new Set((p.materials || []).map(m => m.beneficiary || 'Autre').filter(Boolean))].join(', ')
      ];
    });

    const csvContent = [
      '\uFEFF' + headers.join(';'), // UTF-8 BOM + semicolon-separated headers
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(';'))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `rapport_projets_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onRecordAudit({
      actionType: 'exportation',
      projectId: null,
      projectLabel: null,
      description: buildCsvExportDescription(filteredProjects[0], filteredProjects.length)
    });
  };

  const generateListingReportPDF = () => {
    if (filteredProjects.length === 0) {
      alert("Aucun projet ne correspond aux filtres actifs pour l'export.");
      return;
    }

    const printWindow = window.open('', '_blank', 'width=1100,height=900');
    if (!printWindow) {
      alert("Impossible d'ouvrir la fenêtre d'impression. Veuillez désactiver votre bloqueur de fenêtres surgissantes.");
      return;
    }

    const periodDisplay = getPeriodDisplayLabel();

    const tableRows = filteredProjects
      .map((p) => {
        const partners = getProjectListingPartnerLines(p);
        const completion = getProjectCompletionRate(p);
        const budget = p.budgetTND ? `${p.budgetTND.toLocaleString('fr-TN')} TND` : '—';
        const typeLabel = p.type === 'bilateral' ? 'Bilatéral' : 'Multilatéral';
        const displayName = p.name?.trim() || p.acronym?.trim() || 'Projet sans nom';
        return `
          <tr>
            <td><strong>${displayName}</strong><br/><span style="font-size:11px;color:#64748b">${getProjectDisplayCode(p)}</span></td>
            <td>${typeLabel}</td>
            <td>${partners.line1}<br/><span style="font-size:11px;color:#64748b">${partners.line2}</span></td>
            <td style="text-align:right">${budget}</td>
            <td style="font-size:11px">${p.startDate || '—'} → ${p.endDate || '—'}</td>
            <td style="text-align:center">${completion}% · ${p.activities.length} act.</td>
          </tr>
        `;
      })
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Rapport rapide — Base interactive</title>
        <style>
          ${PDF_PRINT_PAGE_STYLES}
          body { font-family: Inter, system-ui, sans-serif; color: #0f172a; padding: 24px; max-width: 210mm; margin: 0 auto; box-sizing: border-box; }
          .listing-report-heading { text-align: center; margin-bottom: 20px; }
          h1 { font-size: 20px; margin: 0 0 6px; font-weight: 700; }
          .meta { font-size: 12px; color: #64748b; margin: 0; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #e2e8f0; padding: 8px 10px; vertical-align: top; }
          th { background: #f8fafc; text-align: left; font-size: 10px; text-transform: uppercase; }
          @media print {
            body { padding: 0; max-width: none; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div style="text-align: right; margin-bottom: 15px;" class="no-print">
          <button type="button" onclick="window.print()" style="background-color: #4f46e5; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; font-family: sans-serif; font-size: 12px;">🖨️ Imprimer le rapport</button>
        </div>
        ${pdfPrintBannerHtml()}
        <div class="listing-report-heading">
          <h1>Base Interactive des Projets Saisis</h1>
          <p class="meta">${periodDisplay} · ${filteredProjects.length} projet(s)</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Projet / Code</th>
              <th>Type</th>
              <th>Partenaires</th>
              <th>Budget TND</th>
              <th>Calendrier</th>
              <th>Avancement</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 300);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    onRecordAudit({
      actionType: 'exportation',
      projectId: null,
      projectLabel: null,
      description: buildListingPdfExportDescription(periodDisplay, filteredProjects.length)
    });
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(num);
  };

  // Export single project sheet to PDF
  const exportProjectToPDF = (project: Project) => {
    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (!printWindow) {
      alert("Impossible d'ouvrir la fenêtre d'impression. Veuillez désactiver votre bloqueur de fenêtres surgissantes.");
      return;
    }

    const isBilateral = project.type === 'bilateral';
    const projName = getProjectLabel(project);
    const projectCode = getProjectDisplayCode(project);

    // Prepare Materials HTML
    const mats = project.materials || [];
    let materialsHTML = '';
    let materialsTotalValue = 0;
    if (mats.length > 0) {
      materialsHTML = `
        <div class="section">
          <h2>📦 Matériels Reçus pour ce Projet</h2>
          <table>
            <thead>
              <tr>
                <th>Référence</th>
                <th>Désignation / Libellé</th>
                <th style="text-align: center;">Quantité</th>
                <th style="text-align: right;">Prix unitaire (TND)</th>
                <th style="text-align: right;">Valeur totale (TND)</th>
                <th>Bénéficiaire</th>
              </tr>
            </thead>
            <tbody>
              ${mats.map(m => {
                const total = (m.quantity || 0) * (m.price || 0);
                materialsTotalValue += total;
                return `
                  <tr>
                    <td><strong>${m.reference || '-'}</strong></td>
                    <td>${m.label || '-'}</td>
                    <td style="text-align: center;">${m.quantity || 0}</td>
                    <td style="text-align: right;">${(m.price || 0).toLocaleString('fr-TN')} TND</td>
                    <td style="text-align: right;"><strong>${total.toLocaleString('fr-TN')} TND</strong></td>
                    <td>${m.beneficiary || 'Autre'}</td>
                  </tr>
                `;
              }).join('')}
              <tr class="total-row">
                <td colspan="5" style="text-align: right;"><strong>Valeur Totale Estimée des Matériels :</strong></td>
                <td style="text-align: right; color: #4f46e5; font-size: 13px;"><strong>${materialsTotalValue.toLocaleString('fr-TN')} TND</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    } else {
      materialsHTML = `
        <div class="section">
          <h2>📦 Matériels Reçus pour ce Projet</h2>
          <p class="no-data">Aucun matériel ou équipement n'a été enregistré pour ce projet.</p>
        </div>
      `;
    }

    // Prepare Activities HTML
    const acts = project.activities || [];
    let activitiesHTML = '';
    if (acts.length > 0) {
      activitiesHTML = `
        <div class="section">
          <h2>📋 Cadre Opérationnel (Activités)</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 60px; text-align: center;">Réf.</th>
                <th>Libellé</th>
                <th>Résultat associé</th>
                <th>Bénéficiaires</th>
                <th style="width: 90px; text-align: center;">État</th>
                <th style="width: 120px; text-align: center;">Période</th>
              </tr>
            </thead>
            <tbody>
              ${acts.map(a => {
                const act = a as ActivityBilateral | ActivityMultilateral;
                const beneficiaries = getActivityBeneficiaries(act);
                const statusBadge = act.status === 'réalisée' 
                  ? '<span class="badge badge-success">Réalisée</span>' 
                  : '<span class="badge badge-warning">Planifiée</span>';
                return `
                  <tr>
                    <td style="text-align: center;"><strong>${act.index}</strong></td>
                    <td>${escapeHtml(act.label || '-')}</td>
                    <td>${escapeHtml(act.result || 'Non renseigné')}</td>
                    <td>${beneficiaries.length > 0 ? beneficiaries.map(b => escapeHtml(formatBeneficiaryLine(b, act.status))).join('<br>') : '-'}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: center; font-family: monospace; font-size: 11px;">${formatActivityPeriod(act)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      activitiesHTML = `
        <div class="section">
          <h2>📋 Cadre Opérationnel (Activités)</h2>
          <p class="no-data">Aucune activité n'a été enregistrée pour ce projet.</p>
        </div>
      `;
    }

    // Specific Fields
    let specificFieldsHTML = '';
    if (isBilateral) {
      const pBil = project as ProjectBilateral;
      specificFieldsHTML = `
        <div class="grid">
          <div class="card">
            <h3>Localisation Géographique</h3>
            <p><strong>Continent :</strong> ${pBil.continent || '-'}</p>
            <p><strong>Pays Partenaire d'accueil :</strong> ${pBil.country || '-'}</p>
          </div>
          <div class="card">
            <h3>Partenaires Institutionnels</h3>
            <p><strong>Partenaire Tunisien :</strong> ${pBil.tunisianPartner || '-'}</p>
            <p><strong>Partenaire Étranger :</strong> ${pBil.foreignPartner || '-'}</p>
          </div>
        </div>
        <div class="section">
          <h2>Domaines d'Intervention</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
            ${(pBil.domains || []).map(d => `<span class="tag-badge">${d}</span>`).join('')}
            ${(pBil.domains || []).length === 0 ? '<span class="no-data">Aucun domaine spécifié</span>' : ''}
          </div>
        </div>
        ${pBil.description ? `
        <div class="section">
          <h2>Description / Notes du Projet</h2>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 6px; white-space: pre-wrap; font-size: 12px; color: #334155; line-height: 1.5;">${pBil.description}</div>
        </div>` : ''}
      `;
    } else {
      const pMul = project as ProjectMultilateral;
      specificFieldsHTML = `
        <div class="grid">
          <div class="card">
            <h3>Localisation Géographique</h3>
            <p><strong>Portée :</strong> ${pMul.localizationType === 'national' ? 'National' : 'Local / Régional'}</p>
            ${pMul.localizationType === 'local' ? `
              <p><strong>Gouvernorat :</strong> ${pMul.governorate || '-'}</p>
              <p><strong>Délégation :</strong> ${pMul.delegation || '-'}</p>
              <p><strong>Municipalité :</strong> ${pMul.municipality || '-'}</p>
            ` : ''}
          </div>
          <div class="card">
            <h3>Gouvernance & Contacts</h3>
            <p><strong>Bénéficiaire Principal :</strong> ${pMul.implementationPartner || '-'}</p>
            <p><strong>Bailleur / Financement :</strong> ${pMul.financialPartner || '-'}</p>
            <p><strong>Chef de Projet :</strong> ${pMul.projectManager || '-'} (${pMul.responsibleDepartment || '-'})</p>
            <p><strong>Contact :</strong> ${pMul.contactName || '-'} (${pMul.email || '-'})</p>
          </div>
        </div>
        <div class="section">
          <h2>Taux d'Avancement Physique</h2>
          <div class="progress-bar-container">
            <div class="progress-bar" style="width: ${pMul.completionPercentage || 0}%;"></div>
          </div>
          <p style="font-size: 11px; margin-top: 6px; font-weight: bold; color: #4f46e5;">Taux actuel de réalisation : ${pMul.completionPercentage || 0}%</p>
        </div>
        <div class="section">
          <h2>Groupes Cibles Visés</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
            ${(pMul.targetGroups || []).map(g => `<span class="tag-badge">${g}</span>`).join('')}
            ${(pMul.targetGroups || []).length === 0 ? '<span class="no-data">Aucun groupe cible spécifié</span>' : ''}
          </div>
        </div>
        <div class="grid">
          <div class="card" style="margin-bottom: 0;">
            <h3>Résumé d'Impact</h3>
            <p style="white-space: pre-wrap; line-height: 1.5; font-size: 11px; color: #475569;">${pMul.summary || '-'}</p>
          </div>
          <div class="card" style="margin-bottom: 0;">
            <h3>Objectif Clé</h3>
            <p style="white-space: pre-wrap; line-height: 1.5; font-size: 11px; color: #475569;">${pMul.objective || '-'}</p>
          </div>
        </div>
        ${pMul.results && pMul.results.length > 0 ? `
        <div class="section">
          <h2>Résultats Attendus & Obtenus</h2>
          <ul style="margin: 8px 0; padding-left: 20px; font-size: 12px; color: #334155; line-height: 1.6;">
            ${pMul.results.map(r => `<li>${r}</li>`).join('')}
          </ul>
        </div>` : ''}
      `;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Fiche Projet - ${projectCode}</title>
        <style>
          ${PDF_PRINT_PAGE_STYLES}
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;850&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px;
            max-width: 210mm;
            box-sizing: border-box;
            font-size: 12px;
            line-height: 1.4;
          }
          header {
            border-bottom: 3px double #e2e8f0;
            padding-bottom: 20px;
            margin-bottom: 25px;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
          }
          .logo-container {
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .logo-box {
            background-color: #4f46e5;
            color: white;
            padding: 8px 12px;
            border-radius: 8px;
            font-weight: 850;
            font-size: 16px;
          }
          h1 {
            font-size: 20px;
            font-weight: 850;
            color: #0f172a;
            margin: 0;
            letter-spacing: -0.025em;
          }
          .subtitle {
            font-size: 10px;
            text-transform: uppercase;
            font-weight: 600;
            color: #64748b;
            margin-top: 4px;
            letter-spacing: 0.05em;
          }
          .project-meta {
            text-align: right;
          }
          .project-id {
            display: inline-block;
            background-color: #f1f5f9;
            border: 1px solid #cbd5e1;
            padding: 4px 8px;
            border-radius: 4px;
            font-family: monospace;
            font-size: 12px;
            font-weight: 700;
          }
          .project-type-tag {
            display: block;
            margin-top: 6px;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #4f46e5;
          }
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
          }
          .card {
            border: 1px solid #e2e8f0;
            background: #f8fafc;
            border-radius: 8px;
            padding: 15px;
          }
          .card h3 {
            margin: 0 0 10px 0;
            font-size: 11px;
            text-transform: uppercase;
            color: #475569;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 5px;
            letter-spacing: 0.05em;
          }
          .card p {
            margin: 6px 0;
            color: #334155;
          }
          .card p strong {
            color: #0f172a;
          }
          .section {
            margin-bottom: 25px;
          }
          .section h2 {
            font-size: 13px;
            font-weight: 700;
            text-transform: uppercase;
            color: #0f172a;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 6px;
            margin-top: 0;
            margin-bottom: 12px;
            letter-spacing: 0.02em;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
          }
          th {
            background-color: #f1f5f9;
            color: #475569;
            font-weight: 700;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            padding: 8px 10px;
            border-bottom: 2px solid #cbd5e1;
            text-align: left;
          }
          td {
            padding: 8px 10px;
            border-bottom: 1px solid #e2e8f0;
            color: #334155;
          }
          tr:hover td {
            background-color: #f8fafc;
          }
          .total-row td {
            background-color: #f1f5f9;
            border-top: 2px solid #cbd5e1;
            font-weight: bold;
          }
          .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
          }
          .badge-success {
            background-color: #d1fae5;
            color: #065f46;
            border: 1px solid #a7f3d0;
          }
          .badge-warning {
            background-color: #fef3c7;
            color: #92400e;
            border: 1px solid #fde68a;
          }
          .tag-badge {
            background-color: #eff6ff;
            color: #1e40af;
            border: 1px solid #bfdbfe;
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 600;
          }
          .no-data {
            color: #64748b;
            font-style: italic;
            font-size: 11px;
            margin: 10px 0;
          }
          .progress-bar-container {
            width: 100%;
            background-color: #e2e8f0;
            border-radius: 9999px;
            height: 10px;
            margin-top: 10px;
            overflow: hidden;
          }
          .progress-bar {
            background-color: #4f46e5;
            height: 100%;
            border-radius: 9999px;
          }
          .footer-print {
            margin-top: 50px;
            border-top: 1px solid #e2e8f0;
            padding-top: 12px;
            text-align: center;
            font-size: 9px;
            color: #94a3b8;
          }
          @media print {
            body {
              padding: 0;
              max-width: none;
            }
            .no-print {
              display: none;
            }
            tr {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div style="text-align: right; margin-bottom: 15px;" class="no-print">
          <button onclick="window.print()" style="background-color: #4f46e5; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; font-family: sans-serif; font-size: 12px;">🖨️ Imprimer la Fiche</button>
        </div>
        
        ${pdfPrintBannerHtml()}
        <header>
          <div class="logo-container">
            <div class="logo-box">PSAP</div>
            <div>
              <h1>Plateforme de Saisie et d'Analyse de Projets</h1>
              <div class="subtitle">Outil National de Suivi & Reporting • Fiche Projet Individuelle</div>
            </div>
          </div>
          <div class="project-meta">
            <div class="project-id">${projectCode}</div>
            <span class="project-type-tag">${isBilateral ? 'Coopération Bilatérale' : 'Coopération Multilatérale'}</span>
          </div>
        </header>

        <div class="section" style="margin-top: 0;">
          <h2 style="border-bottom: 2px solid #4f46e5; font-size: 14px;">${projName}</h2>
          <p style="font-size: 12px; color: #475569; margin: 4px 0 0 0;"><strong>Nom Thématique :</strong> ${project.name}</p>
        </div>

        <div class="grid">
          <div class="card">
            <h3>Calendrier Opérationnel</h3>
            <p><strong>Date de début :</strong> ${project.startDate}</p>
            <p><strong>Date de fin de validité :</strong> ${project.endDate}</p>
            <p><strong>Durée estimée :</strong> ${project.durationString}</p>
          </div>
          <div class="card">
            <h3>Enveloppe Financière</h3>
            <p><strong>Budget Estimé en DT :</strong> ${project.budgetTND ? `${project.budgetTND.toLocaleString('fr-TN')} TND` : 'Non déclaré'}</p>
            ${project.budgetDevise ? `<p><strong>Budget en Devise Étrangère :</strong> ${project.budgetDevise.toLocaleString('fr-TN')} ${project.budgetCurrencySymbol || 'EUR'}</p>` : ''}
            <p><strong>Date de Création Fiche :</strong> ${new Date(project.createdAt).toLocaleDateString('fr-FR')}</p>
          </div>
        </div>

        ${specificFieldsHTML}
        ${materialsHTML}
        ${activitiesHTML}

        <div class="footer-print">
          Fiche générée automatiquement le ${new Date().toLocaleDateString('fr-FR')} • Plateforme de Saisie et d'Analyse de Projets (PSAP)
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    onRecordAudit({
      actionType: 'exportation',
      projectId: project.id,
      projectLabel: getProjectLabel(project),
      description: buildProjectPdfExportDescription(project)
    });
  };

  const getReportPeriodDisplay = () => (!periodStartYear && !periodEndYear)
    ? 'Toutes les données cataloguées'
    : periodStartYear === periodEndYear && periodStartYear !== ''
      ? `Année ${periodStartYear}`
      : `Période de ${periodStartYear || '…'} à ${periodEndYear || '…'}`;

  // Rapport PDF des bénéficiaires d'activités (distincts des bénéficiaires de matériel)
  const generateBeneficiariesReportPDF = (scope: BeneficiariesReportScope) => {
    const printWindow = window.open('', '_blank', 'width=1000,height=900');
    if (!printWindow) {
      alert("Impossible d'ouvrir la fenêtre d'impression. Veuillez désactiver votre bloqueur de fenêtres surgissantes.");
      return;
    }

    const periodDisplay = getReportPeriodDisplay();
    const projectsForReport = scope === 'all'
      ? filteredByPeriodProjects
      : filteredByPeriodProjects.filter((p) => p.type === scope);
    const report = computeBeneficiariesReport(projectsForReport, periodStart, periodEnd);

    printWindow.document.write(buildBeneficiariesReportHtml(report, { scope, periodDisplay }));
    printWindow.document.close();

    onRecordAudit({
      actionType: 'exportation',
      projectId: null,
      projectLabel: null,
      description: buildBeneficiariesPdfExportDescription(BENEFICIARIES_REPORT_SCOPE_LABELS[scope], periodDisplay)
    });
  };

  // Export annual/periodic materials report to PDF
  const generateMaterialsReportPDF = (scope: MaterialsReportScope = 'all') => {
    const printWindow = window.open('', '_blank', 'width=1000,height=900');
    if (!printWindow) {
      alert("Impossible d'ouvrir la fenêtre d'impression. Veuillez désactiver votre bloqueur de fenêtres surgissantes.");
      return;
    }

    const periodDisplay = getReportPeriodDisplay();

    const projectsForReport =
      scope === 'bilateral'
        ? filteredByPeriodProjects.filter((p) => p.type === 'bilateral')
        : scope === 'multilateral'
          ? filteredByPeriodProjects.filter((p) => p.type === 'multilateral')
          : filteredByPeriodProjects;

    const statsObj = computeMaterialsStats(projectsForReport);
    
    // Breakdown by donor
    const donorRows = statsObj.donorData.map(d => {
      const pct = statsObj.totalValue > 0 ? (d.value / statsObj.totalValue) * 100 : 0;
      let qty = 0;
      statsObj.allMaterialsDetailed.forEach(item => {
        if (item.donor === d.name) {
          qty += item.quantity || 0;
        }
      });
      return `
        <tr>
          <td><strong>${d.name}</strong></td>
          <td style="text-align: right;"><strong>${d.value.toLocaleString('fr-TN')} TND</strong></td>
          <td style="text-align: center;">${pct.toFixed(1)} %</td>
          <td style="text-align: center;">${qty}</td>
        </tr>
      `;
    }).join('');

    // Breakdown by project
    const projectRows = statsObj.projectData.map(pData => {
      const origProj = projectsForReport.find(proj => proj.id === pData.name || (proj.type === 'bilateral' && proj.acronym === pData.name) || proj.name === pData.name);
      const typeLabel = origProj ? (origProj.type === 'bilateral' ? 'Bilatéral' : 'Multilatéral') : '-';
      const beneficiary = origProj ? (origProj.type === 'bilateral' ? origProj.tunisianPartner : origProj.implementationPartner) : '-';
      let qty = 0;
      statsObj.allMaterialsDetailed.forEach(item => {
        if (item.projectName === pData.name) {
          qty += item.quantity || 0;
        }
      });
      return `
        <tr>
          <td><strong>${pData.name}</strong></td>
          <td style="text-align: center;">${typeLabel}</td>
          <td>${beneficiary}</td>
          <td style="text-align: right;"><strong>${pData.value.toLocaleString('fr-TN')} TND</strong></td>
          <td style="text-align: center;">${qty}</td>
        </tr>
      `;
    }).join('');

    // Detailed materials
    const detailedRows = statsObj.allMaterialsDetailed.map(m => {
      return `
        <tr>
          <td><strong>${m.reference || '-'}</strong></td>
          <td>${m.label || '-'}</td>
          <td style="text-align: center;">${m.quantity || 0}</td>
          <td style="text-align: right;">${(m.price || 0).toLocaleString('fr-TN')} TND</td>
          <td style="text-align: right;"><strong>${m.totalValue.toLocaleString('fr-TN')} TND</strong></td>
          <td>${m.projectName}</td>
          <td>${m.donor}</td>
          <td>${m.beneficiary || 'Autre'}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Rapport de Synthèse Matériels - PSAP</title>
        <style>
          ${PDF_PRINT_PAGE_STYLES}
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;850&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px;
            max-width: 210mm;
            box-sizing: border-box;
            font-size: 11px;
            line-height: 1.4;
          }
          .materials-report-heading {
            text-align: center;
            border-bottom: 3px double #e2e8f0;
            padding-bottom: 20px;
            margin-bottom: 25px;
          }
          .materials-report-title {
            font-size: 18px;
            font-weight: 850;
            color: #0f172a;
            margin: 0 0 10px;
            letter-spacing: -0.025em;
          }
          .period-badge {
            display: inline-block;
            background-color: #eef2ff;
            color: #4f46e5;
            border: 1px solid #c7d2fe;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
          }
          .grid-kpi {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 25px;
          }
          .kpi-card {
            border: 1px solid #e2e8f0;
            background: #f8fafc;
            border-radius: 8px;
            padding: 12px;
            text-align: center;
          }
          .kpi-card span {
            display: block;
            font-size: 9px;
            text-transform: uppercase;
            color: #64748b;
            font-weight: 600;
            letter-spacing: 0.02em;
          }
          .kpi-card div {
            font-size: 18px;
            font-weight: 850;
            color: #0f172a;
            margin-top: 4px;
          }
          .kpi-card.highlight div {
            color: #4f46e5;
          }
          .section {
            margin-bottom: 30px;
          }
          .section h2 {
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            color: #0f172a;
            border-bottom: 2px solid #6366f1;
            padding-bottom: 5px;
            margin-top: 0;
            margin-bottom: 12px;
            letter-spacing: 0.02em;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
          }
          th {
            background-color: #f8fafc;
            color: #475569;
            font-weight: 700;
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            padding: 6px 8px;
            border-bottom: 2px solid #cbd5e1;
            text-align: left;
          }
          td {
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
            color: #334155;
          }
          tr:hover td {
            background-color: #f8fafc;
          }
          .total-row td {
            background-color: #f8fafc;
            border-top: 2px solid #cbd5e1;
            font-weight: bold;
          }
          .footer-print {
            margin-top: 50px;
            border-top: 1px solid #e2e8f0;
            padding-top: 12px;
            text-align: center;
            font-size: 8px;
            color: #94a3b8;
          }
          @media print {
            body {
              padding: 0;
              max-width: none;
            }
            .no-print {
              display: none;
            }
            tr {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div style="text-align: right; margin-bottom: 15px;" class="no-print">
          <button onclick="window.print()" style="background-color: #6366f1; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; font-family: sans-serif; font-size: 12px;">🖨️ Imprimer le Rapport</button>
        </div>
        
        ${pdfPrintBannerHtml()}
        <header class="materials-report-heading">
          <h1 class="materials-report-title">Rapport de Synthèse Thématique des Matériels Reçus</h1>
          <div class="period-badge">${periodDisplay}</div>
        </header>

        <div class="grid-kpi">
          <div class="kpi-card highlight">
            <span>Valeur totale matériels</span>
            <div title="${formatCurrencyTND(statsObj.totalValue).replace(/"/g, '&quot;')}">${formatCurrencyTNDCompact(statsObj.totalValue)}</div>
          </div>
          <div class="kpi-card">
            <span>Quantité d'Équipements</span>
            <div>${statsObj.totalQuantity} unités</div>
          </div>
          <div class="kpi-card">
            <span>Nombre de Projets Dotés</span>
            <div>${statsObj.projectData.length}</div>
          </div>
          <div class="kpi-card">
            <span>Nombre de Bailleurs</span>
            <div>${statsObj.donorData.length}</div>
          </div>
        </div>

        <div class="section">
          <h2>1. Synthèse par Bailleur / Source de Financement</h2>
          <table>
            <thead>
              <tr>
                <th>Nom du Bailleur / Source</th>
                <th style="text-align: right;">Valeur cumulée du Matériel (TND)</th>
                <th style="text-align: center;">Part (%)</th>
                <th style="text-align: center;">Nombre d'articles (unités)</th>
              </tr>
            </thead>
            <tbody>
              ${donorRows || '<tr><td colspan="4" class="no-data" style="text-align: center;">Aucune donnée disponible</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="section">
          <h2>2. Synthèse par Projet Réceptionnaire</h2>
          <table>
            <thead>
              <tr>
                <th>Nom du Projet / Acronyme</th>
                <th style="text-align: center;">Type de projet</th>
                <th>Bénéficiaire Principal</th>
                <th style="text-align: right;">Valeur du Matériel (TND)</th>
                <th style="text-align: center;">Nombre d'articles (unités)</th>
              </tr>
            </thead>
            <tbody>
              ${projectRows || '<tr><td colspan="5" class="no-data" style="text-align: center;">Aucune donnée disponible</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="section">
          <h2>3. Registre Détaillé de tous les Équipements Reçus</h2>
          <table>
            <thead>
              <tr>
                <th>Référence</th>
                <th>Désignation / Libellé</th>
                <th style="text-align: center;">Quantité</th>
                <th style="text-align: right;">Prix unitaire</th>
                <th style="text-align: right;">Valeur Totale</th>
                <th>Projet Source</th>
                <th>Bailleur</th>
                <th>Bénéficiaire</th>
              </tr>
            </thead>
            <tbody>
              ${detailedRows || '<tr><td colspan="8" class="no-data" style="text-align: center;">Aucun équipement enregistré</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="footer-print">
          Rapport thématique généré le ${new Date().toLocaleDateString('fr-FR')}
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    onRecordAudit({
      actionType: 'exportation',
      projectId: null,
      projectLabel: null,
      description: buildMaterialsPdfExportDescription(periodDisplay)
    });
  };

  return (
    <>
      <DashboardAnalytics
        visibility={visibility}
        projects={projects}
        filteredByPeriodProjects={filteredByPeriodProjects}
        periodStart={periodStart}
        periodEnd={periodEnd}
        periodStartYear={periodStartYear}
        periodEndYear={periodEndYear}
        availableYears={availableYears}
        endYearOptions={endYearOptions}
        onPeriodStartChange={handlePeriodStartYearChange}
        onPeriodEndChange={handlePeriodEndYearChange}
        onPresetAll={() => {
          setPeriodStartYear('');
          setPeriodEndYear('');
        }}
        onPresetYear={(year) => {
          setPeriodStartYear(year);
          setPeriodEndYear(year);
        }}
        onGenerateMaterialsReportPdf={generateMaterialsReportPDF}
        onGenerateBeneficiariesReportPdf={generateBeneficiariesReportPDF}
      />

    <div className="max-w-[1600px] mx-auto px-4 pb-8 space-y-8" id="dashboard-root">
      {/* 3. APP LISTING AND ADVANCED FILTERBAR */}
      <div
        ref={listingRef}
        // Marge = en-tête + bandeau de filtres (fixe dès md) + 10px de décalage de l'animation d'entrée
        className="space-y-4 pt-4 border-t border-slate-100 scroll-mt-[calc(var(--nav-h,0px)+10px)] md:scroll-mt-[calc(var(--nav-h,0px)+var(--filters-h,0px)+10px)]"
        id="listing-workspace"
      >
        
        {/* Title workspace */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4" id="workspace-controls-bar">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Milestone className="h-5 w-5 text-indigo-600" />
              <span>Base Interactive des Projets Saisis ({filteredProjects.length})</span>
            </h3>
            <p className="text-xs text-slate-500">Filtrage immédiat et consultation du catalogue des données saisies.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="btn-export-listing-pdf"
              onClick={generateListingReportPDF}
              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              title="Rapport rapide PDF de la liste filtrée"
            >
              <Printer className="h-4 w-4" />
              <span>Rapport PDF</span>
            </button>
            <button
              id="btn-export-csv"
              onClick={handleExportCSV}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              title="Télécharger le rapport dynamique CSV compatible Excel"
            >
              <Download className="h-4 w-4" />
              <span>Exporter Rapport CSV</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4" id="filter-bar-widget">
          <div className="space-y-2 flex-1">
            {hasActiveAdvancedCriteria(searchParams) && (
              <p className="text-xs text-indigo-700 font-semibold">
                Critères avancés actifs (budget, dates, taux min).
              </p>
            )}
            <div className="space-y-1 max-w-md">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                Type pour la liste
              </span>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white">
                {(
                  [
                    { id: 'all', label: 'Tous' },
                    { id: 'bilateral', label: 'Bilatéral' },
                    { id: 'multilateral', label: 'Multilatéral' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={`listing-type-${opt.id}`}
                    type="button"
                    onClick={() => setListingTypeFilter(opt.id)}
                    className={`flex-1 text-[11px] font-semibold py-2 px-2 transition-colors cursor-pointer ${
                      listingTypeFilter === opt.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasActiveAdvancedCriteria(searchParams) && (
              <button
                id="btn-reset-advanced-filters"
                type="button"
                onClick={clearAdvancedCriteria}
                className="text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5 inline mr-1" />
                Effacer critères avancés
              </button>
            )}
            <button
              id="btn-open-advanced-search"
              type="button"
              onClick={onOpenAdvancedSearch}
              className="text-xs font-bold px-3 py-2 rounded-lg border bg-white border-slate-200 hover:bg-slate-100 text-slate-700 shadow-sm flex items-center gap-1 cursor-pointer transition-all"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Recherche avancée</span>
            </button>
          </div>
        </div>

        {/* 4. TABLE LISTING */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs" id="table-listing-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" id="projects-data-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 text-[11px] font-bold uppercase tracking-wider select-none">
                  {renderSortableHeader('code', 'Projet/Code')}
                  {renderSortableHeader('type', 'Type')}
                  {renderSortableHeader('partners', 'Partenaires')}
                  {renderSortableHeader('budgetTND', 'Budget TND')}
                  {renderSortableHeader('startDate', 'Calendrier & Durée')}
                  {renderSortableHeader('activities', 'Activités / Avancement')}
                  <th className="py-3 px-4 text-center">Fiche / Supp.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400 font-light">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <AlertCircle className="h-8 w-8 text-slate-300" />
                        <span>Aucun projet ne correspond à vos critères de recherche.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map((p) => {
                    const isBilateral = p.type === 'bilateral';

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors group">
                        
                        {/* Column 1 Identifier */}
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          <div className="space-y-1.5 max-w-sm">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[9px] font-bold font-mono uppercase tracking-wide">
                                {getProjectDisplayCode(p)}
                              </span>
                              {p.acronym && (
                                <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wider uppercase font-sans border border-indigo-100">
                                  {p.acronym}
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-slate-800 leading-normal line-clamp-2" title={p.name}>
                              {p.name || "Projet sans nom"}
                            </div>
                          </div>
                        </td>

                        {/* Column 2 Project Type Badge */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span className={`px-2 py-0.5 font-bold rounded-full text-[9px] ${
                              isBilateral 
                                ? 'bg-blue-50 text-blue-700 border border-blue-100' 
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                            }`}>
                              {isBilateral ? 'Bilatéral' : 'Multilatéral'}
                            </span>
                            <span className="block text-[10px] text-slate-450 leading-normal truncate max-w-[120px]" title={p.projectType}>
                              {p.projectType}
                            </span>
                          </div>
                        </td>

                        {/* Column 3 Partners */}
                        <td className="py-3.5 px-4">
                          {(() => {
                            const partners = getProjectListingPartnerLines(p);
                            return (
                              <div className="space-y-0.5 leading-normal max-w-[200px]">
                                <p className="font-semibold text-slate-700 truncate" title={partners.line1}>
                                  {isBilateral ? '🇹🇳 ' : ''}{partners.line1}
                                </p>
                                <p className="text-[10px] text-slate-500 font-medium truncate" title={partners.line2}>
                                  {isBilateral ? '🌍 ' : ''}{partners.line2}
                                </p>
                              </div>
                            );
                          })()}
                        </td>

                        {/* Column 4 Budget TND */}
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {p.budgetTND ? (
                            <div className="space-y-0.5">
                              <span>{p.budgetTND.toLocaleString('fr-TN')} DT</span>
                              {p.budgetDevise && (
                                <span className="block text-[10px] text-slate-400 font-medium font-mono">
                                  {p.budgetDevise.toLocaleString('fr-TN')} {p.budgetCurrencySymbol}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 font-light italic">Non déclaré</span>
                          )}
                        </td>

                        {/* Column 5 Dates & Durations */}
                        <td className="py-3.5 px-4 font-mono text-[10px] text-slate-600 leading-normal">
                          <div className="space-y-0.5">
                            <div className="flex gap-1 items-center">
                              <Calendar className="h-3 w-3 text-slate-400" />
                              <span>{p.startDate} / {p.endDate}</span>
                            </div>
                            <span className="block text-indigo-650 font-semibold font-sans">
                              Durée: {p.durationString}
                            </span>
                          </div>
                        </td>

                        {/* Column 6 Activities Summary OR Completion Rate */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-1.5">
                            {!isBilateral && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-slate-700">Taux:</span>
                                <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold text-[10px] font-mono">
                                  {(p as ProjectMultilateral).completionPercentage}%
                                </span>
                              </div>
                            )}

                            <div className="text-[10px] text-slate-500 font-medium leading-relaxed">
                              {p.activities.length} activités : 
                              <span className="text-emerald-600 font-semibold ml-1">
                                {p.activities.filter(a => a.status === 'réalisée').length} R.
                              </span>
                              <span> / </span>
                              <span className="text-slate-400">
                                {p.activities.filter(a => a.status === 'planifiée').length} P.
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Column 7 Actions */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {/* View complete button */}
                            <button
                              id={`btn-view-${p.id}`}
                              onClick={() => setSelectedProject(p)}
                              className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 border border-slate-150 hover:border-indigo-250 rounded-lg cursor-pointer transition-colors"
                              title="Défiler la Fiche Complète du Projet"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>

                            {/* Edit button */}
                            <button
                              id={`btn-edit-${p.id}`}
                              onClick={() => onEditProject(p)}
                              className="p-1.5 bg-slate-50 hover:bg-amber-50 text-slate-500 hover:text-amber-600 border border-slate-150 hover:border-amber-250 rounded-lg cursor-pointer transition-colors"
                              title="Modifier la fiche projet"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>

                            {/* Delete button */}
                            <button
                              id={`btn-delete-${p.id}`}
                              onClick={() => {
                                if (confirm(`Êtes-vous sûr de vouloir supprimer définitivement ce projet ${getProjectDisplayCode(p)} ?`)) {
                                  onDeleteProject(p.id);
                                }
                              }}
                              className="p-1.5 bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-650 border border-slate-150 hover:border-red-200 rounded-lg cursor-pointer transition-colors"
                              title="Supprimer définitivement"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* 5. GORGEOUS COMPREHENSIVE NARRATIVE DRAWER Modal - Fiche de Projet detailed view */}
      <AnimatePresence>
        {selectedProject && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[1100] flex justify-end" id="drawer-outer-container">
            {/* Backdrop click closer */}
            <div className="absolute inset-0" onClick={() => setSelectedProject(null)} />
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-white w-full max-w-2xl h-full shadow-2xl relative z-10 overflow-y-auto flex flex-col border-l border-slate-200"
              id="drawer-inner-container"
            >
              {/* Header Drawer */}
              <div className="p-6 bg-slate-50 border-b border-slate-200 sticky top-0 flex items-start justify-between gap-5 z-20">
                <div className="space-y-1 bg-transparent">
                  <div className="flex gap-2 items-center">
                    <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase font-mono bg-indigo-100 text-indigo-700">
                      {getProjectDisplayCode(selectedProject)}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      selectedProject.type === 'bilateral' ? 'bg-blue-105 text-blue-700' : 'bg-indigo-105 text-indigo-750'
                    }`}>
                      {selectedProject.type === 'bilateral' ? 'Fiche Bilatérale' : 'Fiche Multilatérale'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-950 pt-1 leading-normal">
                    {selectedProject.type === 'bilateral' 
                      ? `PROJET : ${getProjectLabel(selectedProject)}`
                      : `${(selectedProject as ProjectMultilateral).name}`}
                  </h3>
                  <p className="text-xs text-slate-450 italic leading-snug">
                    Type: <span className="font-semibold text-slate-700">{selectedProject.projectType}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 bg-transparent">
                  <button
                    id="btn-edit-project-drawer"
                    onClick={() => {
                      onEditProject(selectedProject);
                      setSelectedProject(null);
                    }}
                    className="px-2.5 py-1.5 text-indigo-700 hover:bg-indigo-50 border border-indigo-200 rounded-lg cursor-pointer transition-colors flex items-center gap-1 text-[11px] font-bold"
                    title="Modifier la fiche projet"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Modifier</span>
                  </button>

                  {/* Export PDF Button */}
                  <button
                    id="btn-print-project"
                    onClick={() => exportProjectToPDF(selectedProject)}
                    className="px-2.5 py-1.5 text-indigo-650 hover:bg-indigo-50 border border-indigo-200 rounded-lg cursor-pointer transition-colors flex items-center gap-1 text-[11px] font-bold"
                    title="Exporter en PDF"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Exporter PDF</span>
                  </button>

                  <button
                    id="btn-close-drawer"
                    onClick={() => setSelectedProject(null)}
                    className="p-1 text-slate-450 hover:bg-slate-200 border border-slate-200 rounded-lg cursor-pointer transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {currentUser.profile === 'admin' && (
                <div className="flex border-b border-slate-200 bg-white px-6 sticky top-[88px] z-10">
                  <button
                    type="button"
                    id="drawer-tab-fiche"
                    onClick={() => setDrawerTab('fiche')}
                    className={`pb-3 pt-3 px-4 text-xs font-bold border-b-2 transition-colors ${
                      drawerTab === 'fiche'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Fiche projet
                  </button>
                  <button
                    type="button"
                    id="drawer-tab-historique"
                    onClick={() => setDrawerTab('historique')}
                    className={`pb-3 pt-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
                      drawerTab === 'historique'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    Historique / Journal d&apos;activité
                  </button>
                </div>
              )}

              {drawerTab === 'historique' && currentUser.profile === 'admin' ? (
                <div className="p-6 flex-1">
                  <ProjectActivityLog
                    projectId={selectedProject.id}
                    refreshKey={auditRefreshKey}
                  />
                </div>
              ) : (
              <div className="p-6 space-y-6 flex-1 text-xs text-slate-800 leading-relaxed bg-transparent">
                
                {/* 1. Calendrier Section */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Début du Projet</span>
                    <p className="font-bold text-slate-800 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                      <span>{selectedProject.startDate}</span>
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Fin du projet</span>
                    <p className="font-bold text-slate-800 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                      <span>{selectedProject.endDate}</span>
                    </p>
                  </div>
                  <div className="space-y-0.5 col-span-2 lg:col-span-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Durée Totale</span>
                    <p className="font-extrabold text-indigo-700 font-sans">
                      {selectedProject.durationString}
                    </p>
                  </div>
                </div>

                {/* 2. SPECIFIC SUBSETS OF PROJECT CARD */}

                {/* CASE A: Bilatéral */}
                {selectedProject.type === 'bilateral' && (() => {
                  const pBil = selectedProject as ProjectBilateral;
                  return (
                    <div className="space-y-5">
                      {/* Description / Notes facultatives */}
                      {pBil.description && (
                        <div className="space-y-2">
                          <h4 className="font-semibold text-slate-900 border-l-2 border-blue-500 pl-1.5 uppercase text-[10px]">Description & Notes</h4>
                          <div className="bg-slate-50 p-3 rounded-lg text-slate-650 leading-relaxed font-normal whitespace-pre-wrap">
                            {pBil.description}
                          </div>
                        </div>
                      )}

                      {/* Location details */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-50/50 rounded-lg border border-slate-100">
                          <span className="block text-[10px] text-slate-400 font-semibold uppercase">Continent géographique</span>
                          <span className="font-bold text-slate-800 text-xs block pt-0.5">{pBil.continent}</span>
                        </div>
                        <div className="p-3 bg-slate-50/50 rounded-lg border border-slate-100">
                          <span className="block text-[10px] text-slate-400 font-semibold uppercase">Pays partenaire d'accueil</span>
                          <span className="font-bold text-slate-800 text-xs block pt-0.5">{pBil.country}</span>
                        </div>
                      </div>

                      {/* Partners */}
                      <div className="bg-white border rounded-xl divide-y">
                        <div className="p-3.5 flex justify-between gap-3 items-center">
                          <span className="text-slate-500 font-medium font-mono text-[10px]">Partenaire Tunisien</span>
                          <span className="font-bold text-slate-900 text-right">{pBil.tunisianPartner}</span>
                        </div>
                        <div className="p-3.5 flex justify-between gap-3 items-center">
                          <span className="text-slate-500 font-medium font-mono text-[10px]">Partenaire Étranger Co-bancaire</span>
                          <span className="font-bold text-slate-900 text-right">{pBil.foreignPartner}</span>
                        </div>
                      </div>

                      {/* Domains */}
                      <div className="space-y-2">
                        <h4 className="font-semibold text-slate-900 border-l-2 border-blue-500 pl-1.5 uppercase text-[10px]">Domaines d'Intervention ({pBil.domains.length})</h4>
                        {pBil.domains.length === 0 ? (
                          <span className="text-slate-400 italic font-light">Aucun domaine explicité dans cette fiche.</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {pBil.domains.map((dom, i) => (
                              <span key={`f-dom-${i}`} className="bg-blue-50 text-blue-850 px-2 py-1 rounded text-[10px] font-semibold border border-blue-100">
                                {dom}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })()}

                {/* CASE B: Multilatéral */}
                {selectedProject.type === 'multilateral' && (() => {
                  const pMul = selectedProject as ProjectMultilateral;
                  return (
                    <div className="space-y-5">
                      
                      {/* Meta codes details */}
                      <div className="grid grid-cols-2 gap-4">
                        {pMul.acronym && (
                          <div className="p-3 bg-slate-50/50 rounded-lg border border-slate-100">
                            <span className="block text-[10px] text-slate-400 font-semibold uppercase">Acronyme Officiel</span>
                            <span className="font-bold text-slate-800 block pt-0.5">{pMul.acronym}</span>
                          </div>
                        )}
                        {pMul.programName && (
                          <div className="p-3 bg-slate-50/50 rounded-lg border border-slate-100 col-span-1">
                            <span className="block text-[10px] text-slate-400 font-semibold uppercase">Rattaché au Programme</span>
                            <span className="font-bold text-slate-800 block pt-0.5 truncate">{pMul.programName}</span>
                          </div>
                        )}
                      </div>

                      {/* Completion rate bar details */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                        <div className="flex justify-between items-center text-[10px] font-semibold text-slate-500 uppercase">
                          <span>Progression physique mesurable</span>
                          <span className="text-indigo-650 font-bold font-mono text-xs">{pMul.completionPercentage}% de réalisation</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div 
                            className="bg-indigo-600 h-2 rounded-full transition-all duration-400" 
                            style={{ width: `${pMul.completionPercentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Geolocation tunis details */}
                      <div className="space-y-2">
                        <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Localisation & Emprise</h4>
                        <div className="bg-white border rounded-xl p-3 flex justify-between gap-3 items-center">
                          <span className="text-slate-500">Portée contractuelle</span>
                          <span className="font-bold text-slate-800 uppercase bg-slate-100 px-2.5 py-0.5 rounded text-[10px]">
                            {pMul.localizationType === 'national' ? 'Échelle Nationale' : 'Échelle Locale/Régionale'}
                          </span>
                        </div>
                        {pMul.localizationType === 'local' && (
                          <div className="grid grid-cols-3 gap-3 p-3 bg-indigo-50/50 rounded-xl border border-indigo-50/70 text-center">
                            <div>
                              <span className="block text-[9px] text-slate-400 font-bold uppercase">Gouvernorat</span>
                              <span className="text-xs font-bold text-indigo-950 mt-0.5 block">{pMul.governorate}</span>
                            </div>
                            <div>
                              <span className="block text-[9px] text-slate-400 font-bold uppercase">Délégation</span>
                              <span className="text-xs font-bold text-indigo-950 mt-0.5 block truncate">{pMul.delegation}</span>
                            </div>
                            <div>
                              <span className="block text-[9px] text-slate-400 font-bold uppercase">Municipalité</span>
                              <span className="text-xs font-bold text-indigo-950 mt-0.5 block truncate" title={pMul.municipality}>{pMul.municipality}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Administrative details */}
                      <div className="space-y-2">
                        <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Gouvernance Acteurs & Contact</h4>
                        <div className="bg-white border rounded-xl divide-y">
                          <div className="p-3 flex justify-between items-center gap-3">
                            <span className="text-slate-500 text-[10px] font-mono">Bénéficiaire / Programmeur</span>
                            <span className="font-bold text-slate-900 text-right">{pMul.implementationPartner}</span>
                          </div>
                          <div className="p-3 flex justify-between items-center gap-3">
                            <span className="text-slate-500 text-[10px] font-mono">Bailleur / Financement</span>
                            <span className="font-bold text-slate-900 text-right">{pMul.financialPartner}</span>
                          </div>
                          <div className="p-3 flex justify-between items-center gap-3">
                            <span className="text-slate-500 text-[10px] font-mono">Chef de Projet</span>
                            <span className="font-bold text-slate-900 text-right">{pMul.projectManager} ({pMul.responsibleDepartment})</span>
                          </div>
                          <div className="p-3 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2">
                            <span className="text-slate-500 text-[10px] font-mono">Contact messagerie</span>
                            <div className="flex gap-2 items-center flex-wrap self-end">
                              <span className="font-semibold text-slate-800">{pMul.contactName}</span>
                              <a href={`mailto:${pMul.email}`} className="text-indigo-600 hover:underline flex items-center gap-1 font-semibold text-[10px]">
                                <Mail className="h-3.5 w-3.5 text-indigo-500" />
                                <span>{pMul.email}</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Target group */}
                      <div className="space-y-2">
                        <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Groupes Cibles Visés</h4>
                        {pMul.targetGroups.length === 0 ? (
                          <span className="text-slate-400 italic">Aucun groupe cible explicite.</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {pMul.targetGroups.map((tg, i) => (
                              <span key={`f-tg-${i}`} className="bg-indigo-50 text-indigo-900 px-2 py-1 rounded text-[10px] font-semibold border border-indigo-100">
                                {tg}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Summary Descriptions (Résumé, Objectif, Résultats attendus) */}
                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Résumé d'Impact</h4>
                          <p className="bg-slate-50 p-3 rounded-lg text-slate-700 whitespace-pre-wrap font-normal leading-relaxed">{pMul.summary}</p>
                        </div>

                        <div className="space-y-1">
                          <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Objectif Clé</h4>
                          <p className="bg-slate-50 p-3 rounded-lg text-slate-700 whitespace-pre-wrap font-normal leading-relaxed">{pMul.objective}</p>
                        </div>

                        {pMul.results && pMul.results.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Résultats Structuraux Obtenus / Visés</h4>
                            <div className="space-y-1.5 pl-1" id="results-bullet-list">
                              {pMul.results.map((res, i) => (
                                <div key={`f-res-${i}`} className="flex gap-2.5 items-start">
                                  <ChevronRight className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                                  <span className="font-medium text-slate-700">{res}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })()}

                {/* 3. Budgets de Projet */}
                {selectedProject.budgetTND && (
                  <div className="space-y-2 pt-2">
                    <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">Bilan Financier Estimé</h4>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <span className="block text-[10px] text-slate-400 font-semibold uppercase">Budget Total Déclaré</span>
                        <span className="text-lg font-extrabold text-slate-900 block pt-0.5">{selectedProject.budgetTND.toLocaleString('fr-TN')} TND</span>
                      </div>
                      {selectedProject.budgetDevise && (
                        <div className="text-left sm:text-right">
                          <span className="block text-[10px] text-slate-400 font-semibold uppercase">Montant Devise Étrangère</span>
                          <span className="text-sm font-bold text-indigo-700 block mt-0.5">
                            {selectedProject.budgetDevise.toLocaleString('fr-TN')} {selectedProject.budgetCurrencySymbol || 'EUR'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 3.5. Materials details table */}
                <div className="space-y-3 pt-2">
                  <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-650 pl-1.5 uppercase text-[10px]">
                    Matériels Reçus ({selectedProject.materials?.length || 0})
                  </h4>
                  {(!selectedProject.materials || selectedProject.materials.length === 0) ? (
                    <p className="text-xs text-slate-450 italic pl-1">Aucun matériel ou équipement n'a été consigné pour ce projet.</p>
                  ) : (
                    <div className="border border-slate-150 rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse text-[11px] font-sans">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                            <th className="py-2 px-3">Référence</th>
                            <th className="py-2 px-3">Libellé</th>
                            <th className="py-2 px-3 text-center">Quantité</th>
                            <th className="py-2 px-3 text-right">P.U. (TND)</th>
                            <th className="py-2 px-3 text-right">Total (TND)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedProject.materials.map((m) => (
                            <tr key={m.id} className="hover:bg-slate-50/50">
                              <td className="py-2 px-3 font-mono font-bold text-slate-700">{m.reference}</td>
                              <td className="py-2 px-3 text-slate-800 font-medium">{m.label}</td>
                              <td className="py-2 px-3 text-center text-slate-700 font-medium">{m.quantity}</td>
                              <td className="py-2 px-3 text-right text-slate-600 font-medium">{m.price.toLocaleString('fr-TN')}</td>
                              <td className="py-2 px-3 text-right font-bold text-slate-900">
                                {((m.quantity || 0) * (m.price || 0)).toLocaleString('fr-TN')}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-slate-50/80 font-extrabold border-t border-slate-200">
                            <td colSpan={4} className="py-2.5 px-3 text-right text-slate-650">Valeur totale estimée des matériels :</td>
                            <td className="py-2.5 px-3 text-right text-indigo-700 text-xs">
                              {selectedProject.materials.reduce((acc, curr) => acc + (curr.quantity || 0) * (curr.price || 0), 0).toLocaleString('fr-TN')} TND
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 4. Activities details list */}
                <div className="space-y-3 pt-2">
                  <h4 className="font-semibold text-slate-900 border-l-2 border-indigo-600 pl-1.5 uppercase text-[10px]">
                    Cadre Opérationnel : Activités Saisies ({selectedProject.activities.length})
                  </h4>

                  <div className="space-y-2.5" id="drawer-activities-list">
                    {selectedProject.activities.map((act) => {
                      const isCompleted = act.status === 'réalisée';
                      const beneficiaries = getActivityBeneficiaries(act);
                      return (
                        <div key={act.id} className="bg-slate-50 hover:bg-slate-100/50 p-3 rounded-lg border border-slate-100 flex flex-col gap-2 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-semibold text-slate-500 uppercase">Réf.</span>
                              <span className="h-5 min-w-[1.25rem] px-1.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-bold font-mono flex items-center justify-center">
                                {act.index}
                              </span>
                            </div>
                            <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-md flex items-center gap-1 ${
                              isCompleted 
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                                : 'bg-amber-50 text-amber-800 border border-amber-100'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                              {act.status}
                            </span>
                          </div>

                          <div className="pl-1 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-500 uppercase">Libellé</span>
                            <p className="text-[11px] text-slate-800 leading-relaxed font-medium">
                              {act.label || <span className="italic text-slate-400 font-normal">Non renseigné</span>}
                            </p>
                          </div>

                          <div className="pl-1 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-500 uppercase">Résultat</span>
                            <p className="text-[11px] text-slate-800 leading-relaxed">
                              {act.result || <span className="italic text-slate-400">Non renseigné</span>}
                            </p>
                          </div>

                          <div className="pl-1 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-500 uppercase">Bénéficiaires</span>
                            {beneficiaries.length > 0 ? (
                              <table className="w-full text-[11px] bg-white border border-slate-200 rounded">
                                <thead>
                                  <tr className="text-left text-[10px] text-slate-500">
                                    <th className="px-2 py-1 font-semibold">Type</th>
                                    <th className="px-2 py-1 font-semibold text-right">Prévu</th>
                                    {isCompleted && <th className="px-2 py-1 font-semibold text-right">Réel</th>}
                                    {isCompleted && <th className="px-2 py-1 font-semibold text-right">Écart</th>}
                                  </tr>
                                </thead>
                                <tbody>
                                  {beneficiaries.map((beneficiary) => (
                                    <tr key={`${act.id}-${beneficiary.label}`} className="border-t border-slate-100 text-slate-800">
                                      <td className="px-2 py-1">{beneficiary.label}</td>
                                      <td className="px-2 py-1 text-right">{formatHeadcount(beneficiary.planned)}</td>
                                      {isCompleted && <td className="px-2 py-1 text-right font-semibold">{formatHeadcount(beneficiary.actual)}</td>}
                                      {isCompleted && <td className="px-2 py-1 text-right"><GapBadge value={getBeneficiaryGap(beneficiary)} /></td>}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Aucun bénéficiaire</span>
                            )}
                          </div>

                          <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 pl-1 border-t pt-1.5 border-slate-200/50">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>Période de réalisation : {formatActivityPeriod(act)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
    </>
  );
}
