/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AuditActionType, AuditLogEntry } from '../types';
import { formatAuditTimestamp, getAllAuditLogs, getAuditActionLabel } from '../auditLog';
import { ScrollText, Search, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

interface SystemAuditLogProps {
  auditLogs: AuditLogEntry[];
  onRefreshAuditLogs: () => void;
}

const PAGE_SIZE = 25;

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

export default function SystemAuditLog({ auditLogs, onRefreshAuditLogs }: SystemAuditLogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredLogs = useMemo(() => {
    const sorted = getAllAuditLogs(auditLogs);
    const query = searchTerm.trim().toLowerCase();

    return sorted.filter((log) => {
      if (actionFilter !== 'all' && log.actionType !== actionFilter) return false;

      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        if (new Date(log.timestamp) < from) return false;
      }

      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (new Date(log.timestamp) > to) return false;
      }

      if (!query) return true;

      const haystack = [
        log.description,
        log.userDisplayName,
        log.projectLabel,
        log.projectId,
        getAuditActionLabel(log.actionType)
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [auditLogs, searchTerm, actionFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = filteredLogs.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, actionFilter, dateFrom, dateTo]);

  return (
    <div className="space-y-6" id="system-audit-log">
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-lg text-white">
            <ScrollText className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Audit Log Système</h2>
            <p className="text-slate-400 text-sm mt-1">
              Consultation de toutes les actions enregistrées sur les projets et les exports.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-300 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
            {filteredLogs.length} entrée{filteredLogs.length !== 1 ? 's' : ''}
          </div>
          <button
            type="button"
            onClick={onRefreshAuditLogs}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors"
            title="Rafraîchir les logs"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher (utilisateur, projet, description...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | AuditActionType)}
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
              onChange={(e) => setDateFrom(e.target.value)}
              className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 focus:outline-none focus:border-indigo-500"
              title="Date de début"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 focus:outline-none focus:border-indigo-500"
              title="Date de fin"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {paginatedLogs.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Aucune entrée d&apos;audit ne correspond aux filtres sélectionnés.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left">
                  <th className="py-3 px-4 font-semibold text-slate-600">Date / Heure</th>
                  <th className="py-3 px-4 font-semibold text-slate-600">Utilisateur</th>
                  <th className="py-3 px-4 font-semibold text-slate-600">Type</th>
                  <th className="py-3 px-4 font-semibold text-slate-600">Projet</th>
                  <th className="py-3 px-4 font-semibold text-slate-600">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedLogs.map((log) => (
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
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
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

        {filteredLogs.length > PAGE_SIZE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50">
            <span className="text-[11px] text-slate-500">
              Page {safePage} sur {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-white transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-white transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
