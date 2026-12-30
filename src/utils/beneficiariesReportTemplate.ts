/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  BeneficiariesReport,
  BeneficiariesReportActivity
} from '../hooks/dashboard/computeBeneficiariesReport';
import { getProjectDisplayCode } from '../projectDisplayCode';
import type { ActivityBeneficiary, Project } from '../types';
import { PDF_PRINT_PAGE_STYLES, pdfPrintBannerHtml } from './pdfPrintTemplate';

export type BeneficiariesReportScope = 'all' | 'bilateral' | 'multilateral';

export const BENEFICIARIES_REPORT_SCOPE_LABELS: Record<BeneficiariesReportScope, string> = {
  all: 'Tous les projets',
  bilateral: 'Projets bilatéraux',
  multilateral: 'Projets multilatéraux'
};

const TYPE_LABELS: Record<Project['type'], string> = {
  bilateral: 'Bilatéral',
  multilateral: 'Multilatéral'
};

const REPORT_STYLES = `
  body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #fff; margin: 0 auto; padding: 40px; max-width: 210mm; box-sizing: border-box; font-size: 11px; line-height: 1.4; }
  .report-heading { text-align: center; border-bottom: 3px double #e2e8f0; padding-bottom: 20px; margin-bottom: 20px; }
  .report-heading h1 { font-size: 18px; font-weight: 800; color: #0f172a; margin: 0 0 10px; }
  .badge { display: inline-block; background: #eef2ff; color: #4f46e5; border: 1px solid #c7d2fe; padding: 6px 12px; border-radius: 6px; font-weight: 700; }
  .note { font-size: 10px; color: #64748b; margin: 0 0 20px; }
  .grid-kpi { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 25px; }
  .kpi-card { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 8px; padding: 10px; text-align: center; }
  .kpi-card span { display: block; font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 600; }
  .kpi-card div { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px; }
  .kpi-card small { color: #64748b; font-size: 9px; }
  .section { margin-bottom: 28px; }
  .section h2 { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #0f172a; border-bottom: 2px solid #6366f1; padding-bottom: 5px; margin: 0 0 12px; page-break-after: avoid; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th { background: #f8fafc; color: #475569; font-weight: 700; font-size: 9px; text-transform: uppercase; padding: 6px 8px; border-bottom: 2px solid #cbd5e1; text-align: left; }
  td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; color: #334155; vertical-align: top; overflow-wrap: anywhere; }
  .num { text-align: right; white-space: nowrap; }
  .nowrap { white-space: nowrap; }
  .empty { text-align: center; color: #64748b; }
  .total-row td { background: #f8fafc; border-top: 2px solid #cbd5e1; font-weight: 700; }
  .project-row td { background: #eef2ff; font-weight: 700; color: #312e81; page-break-after: avoid; }
  .footer-print { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 12px; text-align: center; font-size: 8px; color: #94a3b8; }
  .print-action { text-align: right; margin-bottom: 15px; }
  .print-action button { background: #6366f1; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
  @media print {
    body { padding: 0; max-width: none; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    .print-action { display: none; }
    tr { page-break-inside: avoid; }
  }
`;

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
}

const formatCount = (value: number) => value.toLocaleString('fr-TN');

const formatShare = (value: number, total: number) =>
  `${(total > 0 ? (value / total) * 100 : 0).toFixed(1).replace('.', ',')} %`;

/** `AAAA-MM-JJ…` → `JJ/MM/AAAA`, sans décalage de fuseau horaire. */
function formatDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '—';
}

const formatDates = (activity: BeneficiariesReportActivity) =>
  `${formatDate(activity.startDate)}<br>${formatDate(activity.endDate)}`;

const formatCategories = (items: ActivityBeneficiary[]) =>
  items.map((b) => `${escapeHtml(b.label)} : <strong>${formatCount(b.count)}</strong>`).join('<br>');

function projectName(project: Project): string {
  return escapeHtml(project.type === 'bilateral' ? project.acronym || project.name : project.name);
}

const projectReference = (project: Project) =>
  `${escapeHtml(getProjectDisplayCode(project))} — ${projectName(project)}`;

/** Les colonnes préfixées par `#` sont numériques (alignées à droite). */
function table(headers: string[], rows: string, emptyMessage: string): string {
  const head = headers
    .map((h) => (h.startsWith('#') ? `<th class="num">${h.slice(1)}</th>` : `<th>${h}</th>`))
    .join('');
  const body = rows || `<tr><td colspan="${headers.length}" class="empty">${emptyMessage}</td></tr>`;
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

const section = (title: string, content: string) =>
  `<section class="section"><h2>${title}</h2>${content}</section>`;

const kpi = (label: string, value: number, detail = '') =>
  `<div class="kpi-card"><span>${label}</span><div>${formatCount(value)}</div><small>${detail}</small></div>`;

export function buildBeneficiariesReportHtml(
  report: BeneficiariesReport,
  { scope, periodDisplay, generatedAt = new Date() }: {
    scope: BeneficiariesReportScope;
    periodDisplay: string;
    generatedAt?: Date;
  }
): string {
  const { totalCount } = report;
  const noData = "Aucun bénéficiaire d'activité déclaré";
  const average =
    report.projects.length > 0 ? Math.round(totalCount / report.projects.length) : 0;

  const categoryRows = report.categories
    .map((c) => `<tr><td><strong>${escapeHtml(c.label)}</strong></td><td class="num">${formatCount(c.count)}</td><td class="num">${formatShare(c.count, totalCount)}</td><td class="num">${c.activities}</td><td class="num">${c.projects}</td></tr>`)
    .join('');
  const categoryTotal = categoryRows
    ? `<tr class="total-row"><td>Total (sans double compte)</td><td class="num">${formatCount(totalCount)}</td><td class="num">${formatShare(totalCount, totalCount)}</td><td class="num">${report.activitiesWithBeneficiaries}</td><td class="num">${report.projects.length}</td></tr>`
    : '';

  const types: Project['type'][] = scope === 'all' ? ['bilateral', 'multilateral'] : [scope];
  const typeRows = types
    .map((type) => {
      const t = report.byProjectType[type];
      return `<tr><td>${TYPE_LABELS[type]}</td><td class="num">${formatCount(t.count)}</td><td class="num">${formatShare(t.count, totalCount)}</td><td class="num">${t.activities}</td><td class="num">${t.projects}</td></tr>`;
    })
    .join('');

  const statusRows = ([
    ['réalisée', 'Réalisée'],
    ['planifiée', 'Planifiée (effectif prévu)']
  ] as const)
    .map(([status, label]) => {
      const s = report.byStatus[status];
      return `<tr><td>${label}</td><td class="num">${formatCount(s.count)}</td><td class="num">${formatShare(s.count, totalCount)}</td><td class="num">${s.activities}</td></tr>`;
    })
    .join('');

  const projectRows = report.projects
    .map((p) => `<tr><td><strong>${projectReference(p.project)}</strong></td><td class="nowrap">${TYPE_LABELS[p.project.type]}</td><td>${formatCategories(p.categories)}</td><td class="num">${p.activities}</td><td class="num"><strong>${formatCount(p.count)}</strong></td><td class="num">${formatShare(p.count, totalCount)}</td></tr>`)
    .join('');

  const activityRows = report.projects
    .map((p) => {
      const rows = p.details
        .map((a) => `<tr><td class="num">${a.index}</td><td>${escapeHtml(a.label || '—')}</td><td class="nowrap">${formatDates(a)}</td><td class="nowrap">${escapeHtml(a.status)}</td><td>${formatCategories(a.beneficiaries)}</td><td class="num"><strong>${formatCount(a.total)}</strong></td></tr>`)
        .join('');
      return `<tr class="project-row"><td colspan="5">${projectReference(p.project)}</td><td class="num">${formatCount(p.count)}</td></tr>${rows}`;
    })
    .join('');

  const missingRows = report.activitiesWithoutBeneficiaries
    .map(({ project, activity: a }) => `<tr><td>${projectReference(project)}</td><td class="num">${a.index}</td><td>${escapeHtml(a.label || '—')}</td><td class="nowrap">${formatDates(a)}</td><td class="nowrap">${escapeHtml(a.status)}</td></tr>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Rapport de répartition des bénéficiaires d'activités - PSAP</title>
  <style>${PDF_PRINT_PAGE_STYLES}${REPORT_STYLES}</style>
</head>
<body>
  <div class="print-action"><button type="button" onclick="window.print()">Imprimer le rapport</button></div>
  ${pdfPrintBannerHtml()}
  <header class="report-heading">
    <h1>Rapport de répartition des bénéficiaires d'activités</h1>
    <div class="badge">${BENEFICIARIES_REPORT_SCOPE_LABELS[scope]} · ${escapeHtml(periodDisplay)}</div>
  </header>
  <p class="note">Ce rapport porte uniquement sur les bénéficiaires d'activités ; les bénéficiaires de matériel n'y sont pas comptés. Une activité est retenue si ses dates recoupent la période. Une personne ayant participé à plusieurs activités est comptée à chaque participation.</p>
  <div class="grid-kpi">
    ${kpi("Bénéficiaires d'activités", totalCount)}
    ${kpi('Catégories', report.categories.length)}
    ${kpi('Projets concernés', report.projects.length, `sur ${report.projectsAnalyzed}`)}
    ${kpi('Activités concernées', report.activitiesWithBeneficiaries, `sur ${report.activitiesAnalyzed}`)}
    ${kpi('Moyenne par projet', average, 'projets concernés')}
  </div>
  ${section('1. Répartition par catégorie', table(['Catégorie', '#Effectif', '#Part', '#Activités', '#Projets'], categoryRows + categoryTotal, noData))}
  ${section('2. Répartition par type de projet', table(['Type de projet', '#Effectif', '#Part', '#Activités', '#Projets'], typeRows, noData))}
  ${section("3. Répartition par statut d'activité", table(['Statut', '#Effectif', '#Part', '#Activités'], statusRows, noData))}
  ${section('4. Synthèse par projet', table(['Projet', 'Type', 'Détail par catégorie', '#Activités', '#Effectif', '#Part'], projectRows, noData))}
  ${section('5. Registre détaillé des activités', table(['#N°', 'Activité', 'Début / Fin', 'Statut', "Bénéficiaires d'activité", '#Total'], activityRows, noData))}
  ${section('6. Activités sans bénéficiaire déclaré', table(['Projet', '#N°', 'Activité', 'Début / Fin', 'Statut'], missingRows, 'Aucune : toutes les activités de la période ont au moins un bénéficiaire'))}
  <div class="footer-print">Rapport généré le ${generatedAt.toLocaleDateString('fr-FR')}</div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };</script>
</body>
</html>`;
}
