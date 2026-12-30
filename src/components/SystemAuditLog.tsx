/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AuditActionType } from '../types';
import { formatAuditTimestamp, getAuditActionLabel } from '../auditLog';
import { useAuditLogs } from '../hooks/useAuditLogs';
import { AUDIT_PAGE_SIZE, type AuditSortField } from '../services/platformApi';
import AuditPagination from './AuditPagination';
import { Search, ArrowUpDown } from 'lucide-react';

type SortOrder = 'asc' | 'desc';

interface SystemAuditLogProps {
  /** Incrémenté pour forcer un rechargement (clic sur l'onglet déjà ouvert). */
  refreshKey?: number;
}

const AUDIT_REFRESH_MS = 60_000;
const SEARCH_DEBOUNCE_MS = 300;

/** Borne de journée en heure locale, convertie en ISO pour l'API. */
function dayBoundary(day: string, time: string): string | undefined {
  if (!day) return undefined;
  const date = new Date(`${day}T${time}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

const ACTION_OPTIONS: { value: 'all' | AuditActionType; label: string }[] = [
  { value: 'all', label: 'Tous les types' },
  { value: 'creation', label: 'Création' },
  { value: 'modification', label: 'Modification' },
  { value: 'suppression', label: 'Suppression' },
  { value: 'exportation', label: 'Exportation' }
];

function getActionBadgeClasses(actionType: AuditActionType): string {
  switch (actionType) {
    case 'creation':
      return 'bg-emerald-50 text-emerald-800 border-emerald-100';
    case 'modification':
      return 'bg-amber-50 text-amber-800 border-amber-100';
    case 'suppression':
      return 'bg-red-50 text-red-800 border-red-100';
    case 'exportation':
      return 'bg-indigo-50 text-indigo-800 border-indigo-100';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-100';
  }
}

export default function SystemAuditLog({ refreshKey }: SystemAuditLogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<AuditSortField>('timestamp');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const { entries, total, loading, error, reload } = useAuditLogs(
    {
      page: currentPage,
      search: appliedSearch,
      actionType: actionFilter === 'all' ? undefined : actionFilter,
      from: dayBoundary(dateFrom, '00:00:00.000'),
      to: dayBoundary(dateTo, '23:59:59.999'),
      sortBy,
      sortOrder,
    },
    refreshKey
  );
  const totalPages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));

  // La recherche part après une courte pause de frappe
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchTerm.trim();
      if (next === appliedSearch) return;
      setAppliedSearch(next);
      setCurrentPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchTerm, appliedSearch]);

  // Journal ouvert et page visible : rechargement périodique et au retour sur la fenêtre
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void reload();
    };
    const timer = window.setInterval(refresh, AUDIT_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reload]);

  const requestSort = (field: AuditSortField) => {
    setCurrentPage(1);
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const renderSortableHeader = (field: AuditSortField, label: string) => (
    <th
      className="py-3 px-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100 transition-colors"
      onClick={() => requestSort(field)}
    >
      <span className="flex items-center gap-1">
        {label}
        <ArrowUpDown className={`h-3 w-3 ${sortBy === field ? 'text-indigo-600' : ''}`} />
      </span>
    </th>
  );

  return (
    <div className="space-y-6" id="system-audit-log">
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_auto] gap-3">
          <div className="relative md:col-span-2 lg:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher (utilisateur, projet, description...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              maxLength={200}
              className="w-full pl-9 pr-28 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">
              {total} entrée{total !== 1 ? 's' : ''}
            </span>
          </div>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value as 'all' | AuditActionType);
              setCurrentPage(1);
            }}
            className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <input
              type="date"
              value={dateFrom}
              max="9999-12-31"
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 min-w-0 text-sm bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 focus:outline-none focus:border-indigo-500"
              title="Date de début"
            />
            <input
              type="date"
              value={dateTo}
              max="9999-12-31"
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 min-w-0 text-sm bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 focus:outline-none focus:border-indigo-500"
              title="Date de fin"
            />
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="px-4 py-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-700">
          Chargement du journal impossible : {error}
          {entries.length > 0 && ' Les données affichées peuvent ne pas être à jour.'}
        </div>
      )}

      <div
        className={`bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden transition-opacity ${
          loading && entries.length > 0 ? 'opacity-60' : ''
        }`}
        aria-busy={loading}
      >
        {entries.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            {loading
              ? 'Chargement du journal…'
              : error
                ? 'Journal indisponible.'
                : <>Aucune entrée d&apos;audit ne correspond aux filtres sélectionnés.</>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left">
                  {renderSortableHeader('timestamp', 'Date / Heure')}
                  {renderSortableHeader('userDisplayName', 'Utilisateur')}
                  {renderSortableHeader('actionType', 'Type')}
                  {renderSortableHeader('projectLabel', 'Projet')}
                  {renderSortableHeader('description', 'Description')}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {formatAuditTimestamp(log.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {log.userDisplayName}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 text-[9px] font-bold uppercase rounded-md border ${getActionBadgeClasses(log.actionType)}`}
                      >
                        {getAuditActionLabel(log.actionType)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-normal break-words max-w-xs">
                      {log.projectLabel ? (
                        <span className="font-semibold text-slate-800">{log.projectLabel}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 leading-relaxed max-w-md">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AuditPagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
      </div>
    </div>
  );
}
