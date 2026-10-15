/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Project, ProjectBilateral, ProjectMultilateral, ActivityBilateral, ActivityMultilateral, AuditLogEntry, User } from '../types';
import { PREDEFINED_BENEFICIARIES, getActivityBeneficiaries, activityIntersectsPeriod, getBeneficiaryProjectChartKey, CUSTOM_BENEFICIARIES_CHART_KEY } from '../data';
import { generateAvailableYears, yearToPeriodStart, yearToPeriodEnd } from '../generateAvailableYears';
import {
  getProjectAuditLogs,
  getProjectLabel,
  buildProjectPdfExportDescription,
  buildCsvExportDescription,
  buildMaterialsPdfExportDescription
} from '../auditLog';
import { getProjectDisplayCode } from '../projectDisplayCode';
import ProjectActivityLog from './ProjectActivityLog';
import { 
  Building2, Globe2, Landmark, PieChart, Users, Milestone, Calendar, 
  Mail, PhoneCall, ListCollapse, Download, Search, FileSpreadsheet, 
  Trash2, Eye, Filter, ArrowUpDown, ChevronRight, X, AlertCircle, Percent, Edit2, Printer,
  Sparkles, Database, History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  PieChart as RechartsPieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

const COLORS_PALETTE = [
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#3b82f6', // Blue
  '#f43f5e', // Rose
  '#14b8a6', // Teal
  '#64748b'  // Slate
];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length && payload[0]) {
    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg border border-slate-700 shadow-xl text-xs font-sans space-y-1">
        <p className="font-bold text-slate-100">{payload[0].name || 'Inconnu'}</p>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: payload[0].payload?.fill || payload[0].color || '#6366f1' }} />
          <span className="text-slate-300">
            Projets: <span className="font-mono text-emerald-400 font-extrabold">{payload[0].value ?? 0}</span>
          </span>
        </div>
      </div>
    );
  }
  return null;
};

const CustomBudgetTooltipInside = ({ active, payload }: any) => {
  if (active && payload && payload.length && payload[0]) {
    const value = payload[0].value ?? 0;
    const formatted = new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(value);
    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg border border-slate-700 shadow-xl text-xs font-sans space-y-1">
        <p className="font-bold text-slate-100">{payload[0].name || 'Inconnu'}</p>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: payload[0].payload?.fill || payload[0].color || '#3b82f6' }} />
          <span className="text-slate-300">
            Budget: <span className="font-mono text-emerald-400 font-extrabold">{formatted}</span>
          </span>
        </div>
      </div>
    );
  }
  return null;
};

interface DashboardProps {
  projects: Project[];
  onDeleteProject: (id: string) => void;
  onEditProject: (project: Project) => void;
  preOpenProjectId?: string | null;
  onPreOpenConsumed?: () => void;
  currentUser: User;
  auditLogs: AuditLogEntry[];
  onRecordAudit: (partial: Omit<AuditLogEntry, 'id' | 'timestamp' | 'userId' | 'userDisplayName'>) => void;
}

export default function Dashboard({
  projects,
  onDeleteProject,
  onEditProject,
  preOpenProjectId,
  onPreOpenConsumed,
  currentUser,
  auditLogs,
  onRecordAudit
}: DashboardProps) {
  // Filters & State
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'bilateral' | 'multilateral'>('all');
  const [geoFilter, setGeoFilter] = useState<string>('all'); // Continent or Governorate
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

  useEffect(() => {
    if (selectedProject) {
      setDrawerTab('fiche');
    }
  }, [selectedProject?.id]);

  const selectedProjectAuditLogs = useMemo(() => {
    if (!selectedProject) return [];
    return getProjectAuditLogs(auditLogs, selectedProject.id);
  }, [auditLogs, selectedProject?.id, drawerTab]);
  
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

  const isPresetActive = (startYear: number | '', endYear: number | '') =>
    periodStartYear === startYear && periodEndYear === endYear;

  // Expanded Advanced filtering options
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [progressFilter, setProgressFilter] = useState<'all' | 'not_started' | 'running' | 'completed'>('all');
  const [foreignPartnerFilter, setForeignPartnerFilter] = useState<string>('all');
  const [tunisianPartnerFilter, setTunisianPartnerFilter] = useState<string>('all');
  const [minBudgetFilter, setMinBudgetFilter] = useState<string>('');
  const [maxBudgetFilter, setMaxBudgetFilter] = useState<string>('');

  // Sort state
  const [sortBy, setSortBy] = useState<'createdAt' | 'budgetTND' | 'acronym'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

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

  // Extract unique partner lists for selection dropdowns
  const foreignPartnersOptions = useMemo(() => {
    const list = new Set<string>();
    projects.forEach(p => {
      const partner = p.type === 'bilateral' ? p.foreignPartner : p.financialPartner;
      if (partner) list.add(partner.trim());
    });
    return Array.from(list).sort();
  }, [projects]);

  const tunisianPartnersOptions = useMemo(() => {
    const list = new Set<string>();
    projects.forEach(p => {
      const partner = p.type === 'bilateral' ? p.tunisianPartner : p.implementationPartner;
      if (partner) list.add(partner.trim());
    });
    return Array.from(list).sort();
  }, [projects]);

  // Computed statistical indicators (Strictly relative to the filtered pool of the selected period)
  const stats = useMemo(() => {
    let bilCount = 0;
    let mulCount = 0;
    let totalTND = 0;
    let totalActivities = 0;
    let completedActivities = 0;
    let sumMulCompletion = 0;

    // Currency maps for devises aggregation
    const currencyMap: Record<string, number> = {};

    filteredByPeriodProjects.forEach((p) => {
      if (p.type === 'bilateral') {
        bilCount++;
        if (p.budgetTND) totalTND += p.budgetTND;
        if (p.budgetDevise) {
          const sym = p.budgetCurrencySymbol || 'EUR';
          currencyMap[sym] = (currencyMap[sym] || 0) + p.budgetDevise;
        }
        p.activities.forEach(act => {
          totalActivities++;
          if (act.status === 'réalisée') completedActivities++;
        });
      } else {
        mulCount++;
        totalTND += p.budgetTND;
        sumMulCompletion += p.completionPercentage || 0;
        if (p.budgetDevise) {
          const sym = p.budgetCurrencySymbol || 'EUR';
          currencyMap[sym] = (currencyMap[sym] || 0) + p.budgetDevise;
        }
        p.activities.forEach(act => {
          totalActivities++;
          if (act.status === 'réalisée') completedActivities++;
        });
      }
    });

    const averageCompletion = mulCount > 0 ? Math.round(sumMulCompletion / mulCount) : 0;
    const activityRate = totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

    return {
      total: filteredByPeriodProjects.length,
      bilateral: bilCount,
      multilateral: mulCount,
      budgetTND: totalTND,
      devises: currencyMap,
      averageCompletion,
      activityRate,
      totalActivities,
      completedActivities
    };
  }, [filteredByPeriodProjects]);

  // Computed budget distribution by project type for Recharts PieChart
  const financialChartData = useMemo(() => {
    let bilateralTND = 0;
    let multilateralTND = 0;
    filteredByPeriodProjects.forEach((p) => {
      const b = p.budgetTND || 0;
      if (p.type === 'bilateral') {
        bilateralTND += b;
      } else {
        multilateralTND += b;
      }
    });

    return [
      { name: 'Projets Bilatéraux', value: bilateralTND },
      { name: 'Projets Multilatéraux', value: multilateralTND }
    ].filter(item => item.value > 0);
  }, [filteredByPeriodProjects]);

  // Computed continent distribution for Recharts PieChart (Strictly based on the selected period context)
  const continentChartData = useMemo(() => {
    const dataMap: Record<string, number> = {};
    filteredByPeriodProjects.forEach((p) => {
      if (p.type === 'bilateral') {
        const c = p.continent ? p.continent.trim() : 'Non spécifié';
        dataMap[c] = (dataMap[c] || 0) + 1;
      } else {
        const loc = p.localizationType === 'national' ? 'Tunisie (National)' : 'Tunisie (Régional/Local)';
        dataMap[loc] = (dataMap[loc] || 0) + 1;
      }
    });
    return Object.entries(dataMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredByPeriodProjects]);

  // Computed domains / sectors distribution for Recharts PieChart
  const domainsChartData = useMemo(() => {
    const dataMap: Record<string, number> = {};
    filteredByPeriodProjects.forEach((p) => {
      if (p.type === 'bilateral') {
        if (p.domains && p.domains.length > 0) {
          p.domains.forEach((d) => {
            const cleaned = d.trim();
            if (cleaned) {
              dataMap[cleaned] = (dataMap[cleaned] || 0) + 1;
            }
          });
        } else {
          dataMap['Non spécifié (Bilatéral)'] = (dataMap['Non spécifié (Bilatéral)'] || 0) + 1;
        }
      } else {
        const typeLabel = p.projectType ? p.projectType.trim() : 'Multilatéral (Autre)';
        dataMap[typeLabel] = (dataMap[typeLabel] || 0) + 1;
      }
    });
    return Object.entries(dataMap)
      .map(([name, value]) => ({ name, value }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [filteredByPeriodProjects]);

  // Top 5 Continents with others group to maintain premium visual clarity
  const topContinentChartData = useMemo(() => {
    if (continentChartData.length <= 6) return continentChartData;
    const top = continentChartData.slice(0, 5);
    const othersValue = continentChartData.slice(5).reduce((sum, d) => sum + d.value, 0);
    return [...top, { name: 'Autres Zones', value: othersValue }];
  }, [continentChartData]);

  // Top 5 Domains with others group to maintain premium visual clarity
  const topDomainsChartData = useMemo(() => {
    if (domainsChartData.length <= 6) return domainsChartData;
    const top = domainsChartData.slice(0, 5);
    const othersValue = domainsChartData.slice(5).reduce((sum, d) => sum + d.value, 0);
    return [...top, { name: 'Autres Secteurs', value: othersValue }];
  }, [domainsChartData]);

  // Handle cascading geolocation filter options in the filter bar
  const geoOptions = useMemo(() => {
    const options = new Set<string>();
    projects.forEach(p => {
      if (p.type === 'bilateral') {
        options.add(`Continent: ${p.continent}`);
      } else {
        if (p.localizationType === 'local' && p.governorate) {
          options.add(`Gov: ${p.governorate}`);
        } else {
          options.add('National (Multilatéral)');
        }
      }
    });
    return Array.from(options);
  }, [projects]);

  // Sorting and Filtering
  const filteredProjects = useMemo(() => {
    return filteredByPeriodProjects
      .filter((p) => {
        // Search term check
        const term = searchTerm.toLowerCase().trim();
        let matchesSearch = true;
        if (term) {
          const searchableText = [
            getProjectDisplayCode(p),
            p.type === 'bilateral' ? `${p.name || ''} ${p.acronym || ''} ${p.description || ''}` : `${p.name || ''} ${p.acronym || ''} ${p.programName || ''}`,
            p.projectType,
            p.type === 'bilateral' ? p.tunisianPartner : p.implementationPartner,
            p.type === 'bilateral' ? p.foreignPartner : p.financialPartner,
            p.type === 'multilateral' ? p.projectManager : '',
            p.type === 'multilateral' ? p.contactName : '',
            p.type === 'multilateral' ? p.responsibleDepartment : '',
          ].join(' ').toLowerCase();

          matchesSearch = searchableText.includes(term);
        }

        // Type check
        let matchesType = true;
        if (typeFilter !== 'all') {
          matchesType = p.type === typeFilter;
        }

        // Geolocation check
        let matchesGeo = true;
        if (geoFilter !== 'all') {
          if (geoFilter.startsWith('Continent:')) {
            const cont = geoFilter.replace('Continent:', '').trim();
            matchesGeo = p.type === 'bilateral' && p.continent === cont;
          } else if (geoFilter.startsWith('Gov:')) {
            const gov = geoFilter.replace('Gov:', '').trim();
            matchesGeo = p.type === 'multilateral' && p.localizationType === 'local' && p.governorate === gov;
          } else if (geoFilter === 'National (Multilatéral)') {
            matchesGeo = p.type === 'multilateral' && p.localizationType === 'national';
          }
        }

        // Advanced filter - Progress Status
        if (progressFilter !== 'all') {
          const totalActs = p.activities.length;
          const completedActs = p.activities.filter(a => a.status === 'réalisée').length;
          const isMultilateral = p.type === 'multilateral';
          const completionPercentage = isMultilateral 
            ? (p as ProjectMultilateral).completionPercentage 
            : (totalActs > 0 ? Math.round((completedActs / totalActs) * 100) : 0);

          if (progressFilter === 'not_started') {
            if (completionPercentage > 0) return false;
          } else if (progressFilter === 'completed') {
            if (completionPercentage < 100) return false;
          } else if (progressFilter === 'running') {
            if (completionPercentage === 0 || completionPercentage === 100) return false;
          }
        }

        // Advanced filter - Foreign Partner
        if (foreignPartnerFilter !== 'all') {
          const partner = p.type === 'bilateral' ? p.foreignPartner : p.financialPartner;
          if (partner?.trim() !== foreignPartnerFilter) return false;
        }

        // Advanced filter - Tunisian Partner
        if (tunisianPartnerFilter !== 'all') {
          const partner = p.type === 'bilateral' ? p.tunisianPartner : p.implementationPartner;
          if (partner?.trim() !== tunisianPartnerFilter) return false;
        }

        // Advanced filter - Budget Range
        const bAmount = p.budgetTND || 0;
        if (minBudgetFilter && bAmount < parseFloat(minBudgetFilter)) return false;
        if (maxBudgetFilter && bAmount > parseFloat(maxBudgetFilter)) return false;

        return matchesSearch && matchesType && matchesGeo;
      })
      .sort((a, b) => {
        let valA: any = a[sortBy] ?? '';
        let valB: any = b[sortBy] ?? '';

        if (sortBy === 'budgetTND') {
          valA = a.budgetTND || 0;
          valB = b.budgetTND || 0;
        } else if (sortBy === 'acronym') {
          valA = (a.acronym || '').toLowerCase();
          valB = (b.acronym || '').toLowerCase();
        } else if (sortBy === 'createdAt') {
          valA = new Date(a.createdAt).getTime();
          valB = new Date(b.createdAt).getTime();
        }

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
  }, [filteredByPeriodProjects, searchTerm, typeFilter, geoFilter, progressFilter, foreignPartnerFilter, tunisianPartnerFilter, minBudgetFilter, maxBudgetFilter, sortBy, sortOrder]);

  // Toggle Sorting column
  const requestSort = (field: 'createdAt' | 'budgetTND' | 'acronym') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // Real Integration - Download dynamic excel-styled CSV reporting of matching projects
  const handleExportCSV = () => {
    if (filteredProjects.length === 0) {
      alert("Aucun projet ne correspond aux filtres actifs pour l'export.");
      return;
    }

    const headers = [
      'Code Projet', 'Type', 'Acronyme', 'Nom Complet', 'Programme', 'Type Projet',
      'Localisation / Continent', 'Détails Géo / Pays', 'Partenaire Principal', 
      'Partenaire Secondaire / Bailleur', 'Budget TND', 'Budget Devise', 'Devise Symbol',
      'Chef Projet / Responsable', 'E-mail', 'Taux de réalisation (%)',
      'Nb Activités', 'Durée Calculée', 'Date Début', 'Date Fin'
    ];

    const rows = filteredProjects.map((p) => {
      const isBilateral = p.type === 'bilateral';
      return [
        getProjectDisplayCode(p),
        p.type.toUpperCase(),
        p.acronym || '',
        p.name || '',
        isBilateral ? '' : (p.programName || ''),
        p.projectType,
        isBilateral ? p.continent : p.localizationType.toUpperCase(),
        isBilateral ? p.country : (p.localizationType === 'local' ? `${p.governorate} / ${p.delegation} / ${p.municipality}` : 'National'),
        isBilateral ? p.tunisianPartner : p.implementationPartner,
        isBilateral ? p.foreignPartner : p.financialPartner,
        p.budgetTND || '',
        p.budgetDevise || '',
        p.budgetCurrencySymbol || '',
        isBilateral ? '' : `${p.projectManager} (${p.responsibleDepartment})`,
        isBilateral ? '' : p.email,
        isBilateral ? '' : `${p.completionPercentage}%`,
        p.activities.length,
        p.durationString,
        p.startDate,
        p.endDate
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

    filteredProjects.forEach((project) => {
      onRecordAudit({
        actionType: 'exportation',
        projectId: project.id,
        projectLabel: getProjectLabel(project),
        description: buildCsvExportDescription(project, filteredProjects.length)
      });
    });
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(num);
  };

  // Memoized statistics for materials (recalibrated by selected period filters)
  const materialsStats = useMemo(() => {
    let totalValue = 0;
    let totalQuantity = 0;
    const valueByProject: Record<string, { name: string; value: number }> = {};
    const valueByDonor: Record<string, { name: string; value: number }> = {};
    const allMaterialsDetailed: Array<{
      id: string;
      reference: string;
      label: string;
      quantity: number;
      price: number;
      totalValue: number;
      projectName: string;
      donor: string;
    }> = [];

    filteredByPeriodProjects.forEach((p) => {
      const projName = p.type === 'bilateral' ? (p.acronym || p.name) : p.name;
      const donor = p.type === 'bilateral' ? p.foreignPartner : p.financialPartner;
      const mats = p.materials || [];

      mats.forEach((m) => {
        const val = (m.quantity || 0) * (m.price || 0);
        totalValue += val;
        totalQuantity += (m.quantity || 0);

        // Group by project
        const projKey = projName;
        if (!valueByProject[projKey]) {
          valueByProject[projKey] = { name: projName, value: 0 };
        }
        valueByProject[projKey].value += val;

        // Group by donor
        const donorKey = donor || 'Non spécifié';
        if (!valueByDonor[donorKey]) {
          valueByDonor[donorKey] = { name: donorKey, value: 0 };
        }
        valueByDonor[donorKey].value += val;

        allMaterialsDetailed.push({
          id: m.id,
          reference: m.reference,
          label: m.label,
          quantity: m.quantity,
          price: m.price,
          totalValue: val,
          projectName: projName,
          donor: donorKey
        });
      });
    });

    const projectData = Object.values(valueByProject).filter(v => v.value > 0).sort((a, b) => b.value - a.value);
    const donorData = Object.values(valueByDonor).filter(v => v.value > 0).sort((a, b) => b.value - a.value);

    return {
      totalValue,
      totalQuantity,
      projectData,
      donorData,
      allMaterialsDetailed
    };
  }, [filteredByPeriodProjects]);

  // Memoized statistics for activity beneficiaries (filtered by selected period)
  const beneficiariesStats = useMemo(() => {
    let totalCount = 0;
    const byType: Record<string, number> = {};
    const projectChartKeys = [...PREDEFINED_BENEFICIARIES, CUSTOM_BENEFICIARIES_CHART_KEY];
    const projectChartData: Array<Record<string, string | number>> = [];

    filteredByPeriodProjects.forEach((p) => {
      const projName = p.type === 'bilateral' ? (p.acronym || p.name) : p.name;
      const projectEntry: Record<string, string | number> = { name: projName, total: 0 };
      projectChartKeys.forEach((key) => {
        projectEntry[key] = 0;
      });

      p.activities.forEach((act) => {
        if (!activityIntersectsPeriod(act, periodStart, periodEnd)) return;

        getActivityBeneficiaries(act).forEach((entry) => {
          totalCount += entry.count;
          byType[entry.label] = (byType[entry.label] || 0) + entry.count;

          const chartKey = getBeneficiaryProjectChartKey(entry.label);
          if (typeof projectEntry[chartKey] === 'number') {
            projectEntry[chartKey] = (projectEntry[chartKey] as number) + entry.count;
          }
          projectEntry.total = (projectEntry.total as number) + entry.count;
        });
      });

      if ((projectEntry.total as number) > 0) {
        projectChartData.push(projectEntry);
      }
    });

    projectChartData.sort((a, b) => (b.total as number) - (a.total as number));

    const typeDistribution = Object.entries(byType)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      totalCount,
      projectChartData,
      projectChartKeys,
      typeDistribution,
      projectsWithBeneficiaries: projectChartData.length
    };
  }, [filteredByPeriodProjects, periodStart, periodEnd]);

  // Export single project sheet to PDF
  const exportProjectToPDF = (project: Project) => {
    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (!printWindow) {
      alert("Impossible d'ouvrir la fenêtre d'impression. Veuillez désactiver votre bloqueur de fenêtres surgissantes.");
      return;
    }

    const isBilateral = project.type === 'bilateral';
    const projName = isBilateral ? (project as ProjectBilateral).acronym : (project as ProjectMultilateral).name;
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
                  </tr>
                `;
              }).join('')}
              <tr class="total-row">
                <td colspan="4" style="text-align: right;"><strong>Valeur Totale Estimée des Matériels :</strong></td>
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
                <th style="width: 150px; text-align: center;">État</th>
                <th style="width: 180px; text-align: center;">Période</th>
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
                    <td>${act.label || '-'}</td>
                    <td>${act.result || '-'}</td>
                    <td>${beneficiaries.length > 0 ? beneficiaries.map(b => `${b.label} (${b.count})`).join(', ') : '-'}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: center; font-family: monospace; font-size: 11px;">${act.startDate || '-'} à ${act.endDate || '-'}</td>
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
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;850&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            background-color: #ffffff;
            margin: 0;
            padding: 40px;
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

  // Export annual/periodic materials report to PDF
  const generateMaterialsReportPDF = () => {
    const printWindow = window.open('', '_blank', 'width=1000,height=900');
    if (!printWindow) {
      alert("Impossible d'ouvrir la fenêtre d'impression. Veuillez désactiver votre bloqueur de fenêtres surgissantes.");
      return;
    }

    const periodDisplay = (!periodStartYear && !periodEndYear)
      ? 'Toutes les données cataloguées'
      : periodStartYear === periodEndYear && periodStartYear !== ''
        ? `Année ${periodStartYear}`
        : `Période de ${periodStartYear || '…'} à ${periodEndYear || '…'}`;

    const statsObj = materialsStats;
    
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
      const origProj = projects.find(proj => proj.id === pData.name || (proj.type === 'bilateral' && proj.acronym === pData.name) || proj.name === pData.name);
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
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;850&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            background-color: #ffffff;
            margin: 0;
            padding: 40px;
            font-size: 11px;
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
            background-color: #6366f1;
            color: white;
            padding: 8px 12px;
            border-radius: 8px;
            font-weight: 850;
            font-size: 16px;
          }
          h1 {
            font-size: 18px;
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
          .report-meta {
            text-align: right;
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
        
        <header>
          <div class="logo-container">
            <div class="logo-box">PSAP</div>
            <div>
              <h1>Plateforme de Saisie et d'Analyse de Projets</h1>
              <div class="subtitle">Rapport de Synthèse Thématique des Matériels Reçus</div>
            </div>
          </div>
          <div class="report-meta">
            <div class="period-badge">${periodDisplay}</div>
          </div>
        </header>

        <div class="grid-kpi">
          <div class="kpi-card highlight">
            <span>Valeur Totale Reçue</span>
            <div>${statsObj.totalValue.toLocaleString('fr-TN')} TND</div>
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
              </tr>
            </thead>
            <tbody>
              ${detailedRows || '<tr><td colspan="7" class="no-data" style="text-align: center;">Aucun équipement enregistré</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="footer-print">
          Rapport thématique généré le ${new Date().toLocaleDateString('fr-FR')} • PSAP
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

    <div className="space-y-8" id="dashboard-root">
      
      {/* CADRAGE TEMPOREL DYNAMIQUE (PÉRIODE DONNÉE POUR LES KPI) */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4" id="period-context-bar">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-indigo-600" />
              <span className="font-display">Période Temporelle d'Analyse (Période Donnée pour les KPI)</span>
            </h3>
            <p className="text-xs text-slate-500">Recalibre l'ensemble des indicateurs de performance (KPI), des budgets, des devises mobilisées et des graphiques ci-dessous sur cette durée.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-1.5 self-start lg:self-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-1">Filtres préréglés:</span>
            <button
              id="preset-all-time"
              type="button"
              onClick={() => { setPeriodStartYear(''); setPeriodEndYear(''); }}
              className={`px-3 py-1 text-[10px] font-bold rounded-md border cursor-pointer transition-all ${
                isPresetActive('', '')
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              Tout le catalogue
            </button>
            {availableYears.map((year) => (
              <button
                key={`preset-${year}`}
                id={`preset-${year}`}
                type="button"
                onClick={() => { setPeriodStartYear(year); setPeriodEndYear(year); }}
                className={`px-3 py-1 text-[10px] font-bold rounded-md border cursor-pointer transition-all ${
                  isPresetActive(year, year)
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                Année {year}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
          {/* Année de début */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">Année de début</span>
            <div className="relative">
              <select
                id="period-start-year"
                value={periodStartYear === '' ? '' : String(periodStartYear)}
                onChange={(e) => handlePeriodStartYearChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg pl-3.5 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all appearance-none cursor-pointer"
              >
                <option value="">-- Toutes les années --</option>
                {availableYears.map((year) => (
                  <option key={`start-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <Calendar className="absolute right-3.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Année de fin */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">Année de fin</span>
            <div className="relative">
              <select
                id="period-end-year"
                value={periodEndYear === '' ? '' : String(periodEndYear)}
                onChange={(e) => handlePeriodEndYearChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg pl-3.5 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all appearance-none cursor-pointer"
              >
                <option value="">-- Toutes les années --</option>
                {endYearOptions.map((year) => (
                  <option key={`end-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <Calendar className="absolute right-3.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Status Period Indicator */}
          <div className="bg-indigo-50/50 p-3.5 rounded-lg border border-indigo-100 flex items-center justify-between col-span-1 sm:col-span-2 lg:col-span-1 h-[38px]">
            <span className="text-[10px] text-indigo-950 font-bold uppercase tracking-wider">État du cadrage :</span>
            <span className="text-xs font-mono font-bold text-indigo-700">
              {filteredByPeriodProjects.length === projects.length ? (
                "Tout le catalogue de saisie"
              ) : (
                `${filteredByPeriodProjects.length} projets actifs sur la période`
              )}
            </span>
          </div>
        </div>
      </div>

      {/* 1. CARDS / INDICATORS BLOCK */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="stats-kpi-container">
        
        {/* KPI 1 : Nombres de Projets */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between" id="kpi-card-projects">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Total Projets</span>
            <div className="text-3xl font-bold font-display text-slate-900">{stats.total}</div>
            <div className="flex gap-2 text-xs text-slate-500 font-medium pt-1">
              <span className="text-indigo-600 font-semibold">{stats.bilateral} Bilatéraux</span>
              <span>•</span>
              <span className="text-indigo-650 font-semibold">{stats.multilateral} Multilatéraux</span>
            </div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <Building2 className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 2 : Budgets Cumulés Dinar */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between" id="kpi-card-budget">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Budgets Cumulés (TND)</span>
            <div className="text-2xl font-bold font-display text-slate-900 truncate max-w-[180px]">
              {formatNumber(stats.budgetTND)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Estimations globales sur déclarations</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <Landmark className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 3 : Taux Réalisation Multilatéral */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between" id="kpi-card-percentage">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Réalisation Moyen (Mul)</span>
            <div className="text-3xl font-bold font-display text-slate-900 flex items-center gap-1.5">
              <span>{stats.averageCompletion}%</span>
            </div>
            {/* Simple progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
              <div 
                className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${stats.averageCompletion}%` }}
              />
            </div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <Percent className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 4 : Activités Réalisées */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between" id="kpi-card-activities">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Avancement des Activités</span>
            <div className="text-3xl font-bold font-display text-slate-900">
              {stats.activityRate}%
            </div>
            <div className="text-xs text-slate-500 pt-1 font-medium">
              <span className="text-emerald-600 font-semibold">{stats.completedActivities} réalisées</span>
              <span> / {stats.totalActivities}</span>
            </div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Milestone className="h-6 w-6" />
          </div>
        </div>

      </div>

      {/* 2. ANALYSE ET GRAPHIQUES RECHARTS DYNAMIQUES */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="visual-charts-panels">
        
        {/* CHART 1: Répartition du Financement par Type de Projet (Recharts PieChart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-4 flex flex-col justify-between" id="chart-panel-financial">
          <div className="space-y-1">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Répartition Budgétaire (TND)</h4>
              <PieChart className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-[11px] text-slate-400">Part du budget allouée entre bilatéral et multilatéral.</p>
          </div>

          <div className="h-44 relative flex items-center justify-center">
            {financialChartData.length === 0 ? (
              <p className="text-slate-400 text-xs font-light text-center">Aucun budget déclaré sur la période.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={financialChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                  >
                    <Cell fill="#3b82f6" />
                    <Cell fill="#6366f1" />
                  </Pie>
                  <Tooltip content={<CustomBudgetTooltipInside />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            )}
            
            {/* Center Summary Label */}
            {financialChartData.length > 0 && (
              <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Total</span>
                <span className="text-xs font-extrabold text-slate-700 truncate max-w-[95px]">
                  {formatNumber(stats.budgetTND).replace('TND', '')}
                </span>
              </div>
            )}
          </div>

          {/* Simple Legend List */}
          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
            {financialChartData.map((item, idx) => {
              const pct = stats.budgetTND > 0 ? (item.value / stats.budgetTND) * 100 : 0;
              const color = idx === 0 ? 'bg-blue-500' : 'bg-indigo-500';
              return (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`h-2.5 w-2.5 rounded-full ${color} shrink-0`} />
                    <span className="text-slate-600 font-medium truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-900 font-bold font-mono">{formatNumber(item.value)}</span>
                    <span className="text-[10px] text-slate-450 font-semibold">({pct.toFixed(1)}%)</span>
                  </div>
                </div>
              );
            })}
            {financialChartData.length === 0 && (
              <div className="text-center text-[11px] text-slate-400 py-2">Données insuffisantes</div>
            )}
          </div>
        </div>

        {/* CHART 2: Répartition par Continent / Zone Géo (Recharts PieChart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-4 flex flex-col justify-between" id="chart-panel-continents">
          <div className="space-y-1">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Provenance / Continents</h4>
              <Globe2 className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="text-[11px] text-slate-400">Origine des pays partenaires et portée de l'analyse.</p>
          </div>

          <div className="h-44 relative flex items-center justify-center">
            {topContinentChartData.length === 0 ? (
              <p className="text-slate-400 text-xs font-light text-center">Aucune zone géo à afficher.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={topContinentChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={2}
                  >
                    {topContinentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            )}
            
            {/* Center Summary Label */}
            {topContinentChartData.length > 0 && (
              <div className="absolute flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Zones</span>
                <span className="text-xs font-extrabold text-slate-700">
                  {continentChartData.length} en tout
                </span>
              </div>
            )}
          </div>

          {/* Legend list */}
          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs max-h-32 overflow-y-auto custom-scrollbar-thin">
            {topContinentChartData.map((item, idx) => {
              const totalItemsCount = stats.total || 1;
              const pct = (item.value / totalItemsCount) * 100;
              const color = COLORS_PALETTE[idx % COLORS_PALETTE.length];
              return (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-slate-600 font-medium truncate" title={item.name}>{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1 text-right shrink-0">
                    <span className="text-slate-800 font-bold font-mono">{item.value} proj.</span>
                    <span className="text-[10px] text-slate-400 font-semibold">({pct.toFixed(0)}%)</span>
                  </div>
                </div>
              );
            })}
            {topContinentChartData.length === 0 && (
              <div className="text-center text-[11px] text-slate-400 py-2">Aucun projet actif</div>
            )}
          </div>
        </div>

        {/* CHART 3: Répartition par Domaine / Secteur d'Intervention (Recharts PieChart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-4 flex flex-col justify-between" id="chart-panel-domains">
          <div className="space-y-1">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Secteurs & Domaines</h4>
              <Milestone className="h-4 w-4 text-amber-500" />
            </div>
            <p className="text-[11px] text-slate-400">Répartition thématique par domaines d'action prioritaires.</p>
          </div>

          <div className="h-44 relative flex items-center justify-center">
            {topDomainsChartData.length === 0 ? (
              <p className="text-slate-400 text-xs font-light text-center">Aucun domaine renseigné.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={topDomainsChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={2}
                  >
                    {topDomainsChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_PALETTE[(index + 2) % COLORS_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            )}
            
            {/* Center Summary Label */}
            {topDomainsChartData.length > 0 && (
              <div className="absolute flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Domaines</span>
                <span className="text-xs font-extrabold text-slate-700">
                  {domainsChartData.length} totaux
                </span>
              </div>
            )}
          </div>

          {/* Legend list */}
          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs max-h-32 overflow-y-auto custom-scrollbar-thin">
            {topDomainsChartData.map((item, idx) => {
              const totalItemsCount = stats.total || 1;
              const pct = (item.value / totalItemsCount) * 100;
              const color = COLORS_PALETTE[(idx + 2) % COLORS_PALETTE.length];
              return (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-slate-600 font-medium truncate" title={item.name}>{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1 text-right shrink-0">
                    <span className="text-slate-800 font-bold font-mono">{item.value} {item.value > 1 ? 'projs' : 'proj'}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">({pct.toFixed(0)}%)</span>
                  </div>
                </div>
              );
            })}
            {topDomainsChartData.length === 0 && (
              <div className="text-center text-[11px] text-slate-400 py-2">Aucun domaine enregistré</div>
            )}
          </div>
        </div>

        {/* Full-width Currencies Panel below the charts */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-4 md:col-span-2 lg:col-span-3 font-sans" id="chart-panel-currencies">
          <div className="flex items-center justify-between border-b pb-3">
            <h4 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">Bilan des Devises Étrangères Mobilisées</h4>
            <Globe2 className="h-4 w-4 text-indigo-500" />
          </div>

          <div className="min-h-16 flex flex-col justify-center" id="currencies-visual-bars">
            {Object.keys(stats.devises).length === 0 ? (
              <p className="text-slate-400 text-xs text-center font-light py-4 animate-pulse">Aucun budget devise étrangère déclaré sur cette période.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 p-1">
                {Object.entries(stats.devises).map(([currency, sum]) => {
                  const sumVal = sum as number;
                  const devisesValues = Object.values(stats.devises) as number[];
                  const maxsum = Math.max(...devisesValues);
                  const percentageWidth = maxsum > 0 ? (sumVal / maxsum) * 100 : 0;
                  
                  return (
                    <div key={currency} className="bg-slate-50/50 p-4 border border-slate-100 rounded-xl space-y-2">
                      <div className="flex justify-between items-center text-xs font-semibold">
                        <span className="text-indigo-700 bg-indigo-50 font-mono font-bold tracking-wide rounded-md px-2 py-0.5 border border-indigo-150 uppercase">{currency}</span>
                        <span className="text-slate-800 font-extrabold font-mono text-[13px]">{new Intl.NumberFormat('fr-TN').format(sumVal)} {currency}</span>
                      </div>
                      <div className="w-full bg-slate-100 border border-slate-200/50 rounded-full h-3">
                        <div 
                          className="bg-indigo-500 h-2.5 rounded-full transition-all duration-700"
                          style={{ width: `${percentageWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* SECTION : ANALYSE DES MATÉRIELS & ÉQUIPEMENTS */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6" id="materials-analysis-section">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <span className="font-display">Suivi & Analyse des Matériels Reçus</span>
            </h3>
            <p className="text-xs text-slate-500">
              Visualisation de la valeur estimée des équipements et matériels reçus par projet et par bailleur sur la période sélectionnée.
            </p>
          </div>
          <button
            id="btn-report-materials-pdf"
            onClick={generateMaterialsReportPDF}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            title="Générer le rapport de synthèse annuel/périodique des matériels"
          >
            <Printer className="h-4 w-4" />
            <span>Générer Rapport Matériels (PDF)</span>
          </button>
        </div>

        {/* Materials KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* KPI 1 : Valeur Totale */}
          <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Valeur Totale Matériels</span>
              <div className="text-2xl font-extrabold text-indigo-650 font-display">
                {formatNumber(materialsStats.totalValue)}
              </div>
              <p className="text-[10px] text-slate-400">Cumulé sur la période sélectionnée</p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>

          {/* KPI 2 : Quantité Totale */}
          <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Nombre d'Équipements</span>
              <div className="text-2xl font-extrabold text-slate-900 font-display">
                {materialsStats.totalQuantity} unités
              </div>
              <p className="text-[10px] text-slate-400">Matériels enregistrés au total</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <Database className="h-5 w-5" />
            </div>
          </div>

          {/* KPI 3 : Nombre de Projets concernés */}
          <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Projets Dotés</span>
              <div className="text-2xl font-extrabold text-slate-900 font-display">
                {materialsStats.projectData.length} projets
              </div>
              <p className="text-[10px] text-slate-400">Ayant reçu du matériel sur la période</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Value by Project */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Valeur des Matériels par Projet</h4>
              <p className="text-[11px] text-slate-400">Distribution thématique de la valeur reçue par chaque projet.</p>
            </div>
            <div className="h-64">
              {materialsStats.projectData.length === 0 ? (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
                  <span className="text-xs text-slate-400 font-light">Aucun matériel déclaré pour ces projets.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={materialsStats.projectData} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `${v / 1000}k`} />
                    <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} width={120} tickFormatter={(v) => v.length > 18 ? `${v.substring(0, 15)}...` : v} />
                    <Tooltip formatter={(value: any) => [formatNumber(Number(value)), 'Valeur']} />
                    <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]}>
                      {materialsStats.projectData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 2: Value by Donor */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Valeur des Matériels par Bailleur / Source</h4>
              <p className="text-[11px] text-slate-400">Participation financière de chaque bailleur sous forme d'équipements.</p>
            </div>
            <div className="h-64">
              {materialsStats.donorData.length === 0 ? (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
                  <span className="text-xs text-slate-400 font-light">Aucun matériel déclaré pour ces bailleurs.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={materialsStats.donorData} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `${v / 1000}k`} />
                    <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} width={120} tickFormatter={(v) => v.length > 18 ? `${v.substring(0, 15)}...` : v} />
                    <Tooltip formatter={(value: any) => [formatNumber(Number(value)), 'Valeur']} />
                    <Bar dataKey="value" fill="#06b6d4" radius={[0, 4, 4, 0]}>
                      {materialsStats.donorData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_PALETTE[(index + 3) % COLORS_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION : RÉPARTITION DES BÉNÉFICIAIRES PAR PROJET */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6" id="beneficiaries-analysis-section">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              <span className="font-display">Répartition des Bénéficiaires par Projet</span>
            </h3>
            <p className="text-xs text-slate-500">
              Analyse des bénéficiaires associés aux activités, filtrée selon la période sélectionnée en haut de page.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Total Bénéficiaires</span>
              <div className="text-2xl font-extrabold text-emerald-700 font-display">
                {beneficiariesStats.totalCount}
              </div>
              <p className="text-[10px] text-slate-400">Effectifs cumulés sur la période sélectionnée</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <Users className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Types Distincts</span>
              <div className="text-2xl font-extrabold text-slate-900 font-display">
                {beneficiariesStats.typeDistribution.length}
              </div>
              <p className="text-[10px] text-slate-400">Catégories de bénéficiaires touchées</p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
              <ListCollapse className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Projets Concernés</span>
              <div className="text-2xl font-extrabold text-slate-900 font-display">
                {beneficiariesStats.projectsWithBeneficiaries}
              </div>
              <p className="text-[10px] text-slate-400">Projets avec au moins un bénéficiaire</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Bénéficiaires par Projet</h4>
              <p className="text-[11px] text-slate-400">Répartition empilée par type de bénéficiaire et par projet.</p>
            </div>
            <div className="h-72">
              {beneficiariesStats.projectChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
                  <span className="text-xs text-slate-400 font-light">Aucun bénéficiaire déclaré pour cette période.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={beneficiariesStats.projectChartData} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} width={120} tickFormatter={(v) => v.length > 18 ? `${v.substring(0, 15)}...` : v} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    {PREDEFINED_BENEFICIARIES.map((beneficiary, index) => (
                      <Bar
                        key={beneficiary}
                        dataKey={beneficiary}
                        stackId="beneficiaries"
                        fill={COLORS_PALETTE[index % COLORS_PALETTE.length]}
                      />
                    ))}
                    <Bar
                      key={CUSTOM_BENEFICIARIES_CHART_KEY}
                      dataKey={CUSTOM_BENEFICIARIES_CHART_KEY}
                      stackId="beneficiaries"
                      fill="#64748b"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Répartition Globale par Type</h4>
              <p className="text-[11px] text-slate-400">Volume total de chaque catégorie de bénéficiaire sur la période.</p>
            </div>
            <div className="h-72">
              {beneficiariesStats.typeDistribution.length === 0 ? (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg">
                  <span className="text-xs text-slate-400 font-light">Aucun bénéficiaire déclaré pour cette période.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={beneficiariesStats.typeDistribution} margin={{ left: 10, right: 20, top: 10, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} angle={-25} textAnchor="end" height={70} />
                    <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]}>
                      {beneficiariesStats.typeDistribution.map((entry, index) => (
                        <Cell key={`beneficiary-type-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. APP LISTING AND ADVANCED FILTERBAR */}
      <div className="space-y-4 pt-4 border-t border-slate-100" id="listing-workspace">
        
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
            {/* Export Reporting Dynamic Button */}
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

        {/* Filters bar widget container */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4" id="filter-bar-widget">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="search-input"
                type="text"
                placeholder="Rechercher par mot-clé, acronyme..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="text-xs w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3.5 py-2 focus:outline-none focus:border-indigo-400"
              />
            </div>

            {/* Type Filter */}
            <div className="flex gap-2">
              <span className="text-xs font-semibold text-slate-500 shrink-0 self-center hidden lg:inline">Type:</span>
              <select
                id="filter-type-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="text-xs w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
              >
                <option value="all">Tous les types de projet</option>
                <option value="bilateral">Bilatéraux (Formulaires de Saisie 1)</option>
                <option value="multilateral">Multilatéraux (Formulaires de Saisie 2)</option>
              </select>
            </div>

            {/* Location Cascading Filter */}
            <div className="flex gap-2">
              <span className="text-xs font-semibold text-slate-500 shrink-0 self-center hidden lg:inline font-mono">Géo:</span>
              <select
                id="filter-geo-select"
                value={geoFilter}
                onChange={(e) => setGeoFilter(e.target.value)}
                className="text-xs w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
              >
                <option value="all">Toutes localisations</option>
                {geoOptions.map((opt, i) => (
                  <option key={`optgeo-${i}`} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 justify-end">
              {/* Reset button */}
              {(searchTerm || typeFilter !== 'all' || geoFilter !== 'all' || progressFilter !== 'all' || foreignPartnerFilter !== 'all' || tunisianPartnerFilter !== 'all' || minBudgetFilter || maxBudgetFilter) && (
                <button
                  id="btn-reset-filters"
                  onClick={() => {
                    setSearchTerm('');
                    setTypeFilter('all');
                    setGeoFilter('all');
                    setProgressFilter('all');
                    setForeignPartnerFilter('all');
                    setTunisianPartnerFilter('all');
                    setMinBudgetFilter('');
                    setMaxBudgetFilter('');
                  }}
                  className="text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-lg transition-colors cursor-pointer"
                  title="Réinitialiser tous les filtres actifs"
                >
                  <X className="h-3.5 w-3.5 inline mr-1" />
                  Effacer
                </button>
              )}

              {/* Toggle advanced button */}
              <button
                id="btn-toggle-advanced"
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className={`text-xs font-bold px-3 py-2 rounded-lg border flex items-center gap-1 cursor-pointer transition-all ${
                  showAdvanced 
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                    : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700 shadow-sm'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>{showAdvanced ? 'Fermer Options' : 'Recherche Avancée'}</span>
              </button>
            </div>
          </div>

          {/* Collapsible Advanced Filters Section */}
          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200" id="advanced-filters-panel">
              {/* Progress Filter */}
              <div className="space-y-1">
                <label htmlFor="filter-progress" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">État d'Avancement</label>
                <select
                  id="filter-progress"
                  value={progressFilter}
                  onChange={(e) => setProgressFilter(e.target.value as any)}
                  className="text-xs w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400 shadow-sm"
                >
                  <option value="all">Tous les avancements</option>
                  <option value="not_started">Non démarrés (0% de réalisation)</option>
                  <option value="running">En cours d'exécution (1% - 99%)</option>
                  <option value="completed">Achevés / Clôturés (100%)</option>
                </select>
              </div>

              {/* Foreign Partner Option */}
              <div className="space-y-1">
                <label htmlFor="filter-foreign-partner" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">Bailleur / Partenaire Étranger</label>
                <select
                  id="filter-foreign-partner"
                  value={foreignPartnerFilter}
                  onChange={(e) => setForeignPartnerFilter(e.target.value)}
                  className="text-xs w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400 shadow-sm"
                >
                  <option value="all">Tous les partenaires étrangers</option>
                  {foreignPartnersOptions.map((opt, i) => (
                    <option key={`foreignopt-${i}`} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* Tunisian Partner Option */}
              <div className="space-y-1">
                <label htmlFor="filter-tunisian-partner" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">Bénéficiaire / Partenaire Tunisien</label>
                <select
                  id="filter-tunisian-partner"
                  value={tunisianPartnerFilter}
                  onChange={(e) => setTunisianPartnerFilter(e.target.value)}
                  className="text-xs w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400 shadow-sm"
                >
                  <option value="all">Tous les ministères / partenaires</option>
                  {tunisianPartnersOptions.map((opt, i) => (
                    <option key={`tunopt-${i}`} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* Budget TND range filter */}
              <div className="space-y-1">
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">Intervalle de Budget (TND)</span>
                <div className="flex items-center gap-2">
                  <input
                    id="filter-min-budget"
                    type="number"
                    min="0"
                    placeholder="Min"
                    value={minBudgetFilter}
                    onChange={(e) => setMinBudgetFilter(e.target.value)}
                    className="text-xs bg-white border border-slate-200 rounded-lg p-1.5 w-1/2 focus:outline-none focus:border-indigo-400 shadow-sm"
                  />
                  <span className="text-[10px] text-slate-400 font-bold uppercase">à</span>
                  <input
                    id="filter-max-budget"
                    type="number"
                    min="0"
                    placeholder="Max"
                    value={maxBudgetFilter}
                    onChange={(e) => setMaxBudgetFilter(e.target.value)}
                    className="text-xs bg-white border border-slate-200 rounded-lg p-1.5 w-1/2 focus:outline-none focus:border-indigo-400 shadow-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. TABLE LISTING */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs" id="table-listing-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" id="projects-data-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 text-[11px] font-bold uppercase tracking-wider select-none">
                  <th className="py-3 px-4">Projet/Code</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Partenaires (Principal / Bailleur)</th>
                  <th className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('budgetTND')}>
                    <span className="flex items-center gap-1">
                      Budget TND
                      <ArrowUpDown className="h-3 w-3 font-semibold" />
                    </span>
                  </th>
                  <th className="py-3 px-4">Calendrier & Durée</th>
                  <th className="py-3 px-4">Activités / Avancement</th>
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
                          <div className="space-y-0.5 leading-normal max-w-[200px]">
                            <p className="font-semibold text-slate-700 truncate" title={isBilateral ? p.tunisianPartner : (p as ProjectMultilateral).implementationPartner}>
                              🇹🇳 {isBilateral ? p.tunisianPartner : (p as ProjectMultilateral).implementationPartner}
                            </p>
                            <p className="text-[10px] text-slate-500 font-medium truncate" title={isBilateral ? p.foreignPartner : (p as ProjectMultilateral).financialPartner}>
                              🌍 {isBilateral ? p.foreignPartner : (p as ProjectMultilateral).financialPartner}
                            </p>
                          </div>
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
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex justify-end" id="drawer-outer-container">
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
                      ? `PROJET : ${(selectedProject as ProjectBilateral).acronym}`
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
                    logs={selectedProjectAuditLogs}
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
                            <div className="flex flex-wrap gap-1">
                              {beneficiaries.length > 0 ? beneficiaries.map((beneficiary) => (
                                <span key={`${act.id}-${beneficiary.label}`} className="px-1.5 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-100 rounded text-[10px]">
                                  {beneficiary.label} <strong className="text-indigo-600">×{beneficiary.count}</strong>
                                </span>
                              )) : (
                                <span className="text-[10px] text-slate-400 italic">Aucun bénéficiaire</span>
                              )}
                            </div>
                          </div>

                          {act.startDate && (
                            <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 pl-1 border-t pt-1.5 border-slate-200/50">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              <span>Période de réalisation : {act.startDate} à {act.endDate}</span>
                            </div>
                          )}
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
  );
}
