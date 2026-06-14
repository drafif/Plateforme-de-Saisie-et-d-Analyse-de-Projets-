/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuditLogEntry } from '../types';
import { formatAuditTimestamp, getAuditActionLabel } from '../auditLog';
import { History, User as UserIcon } from 'lucide-react';

interface ProjectActivityLogProps {
  logs: AuditLogEntry[];
}

function getActionBadgeClasses(actionType: AuditLogEntry['actionType']): string {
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

export default function ProjectActivityLog({ logs }: ProjectActivityLogProps) {
  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
        <History className="h-10 w-10 text-slate-300" />
        <p className="text-sm text-slate-500">Aucune action enregistrée pour ce projet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3" id="project-activity-log">
      {logs.map((log, index) => (
        <div
          key={log.id}
          className="relative pl-6 pb-4 border-l-2 border-slate-200 last:pb-0"
        >
          <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-white" />

          <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <time className="text-[11px] font-mono text-slate-500">
                {formatAuditTimestamp(log.timestamp)}
              </time>
              <span
                className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-md border ${getActionBadgeClasses(log.actionType)}`}
              >
                {getAuditActionLabel(log.actionType)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
              <UserIcon className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-semibold text-slate-800">{log.userDisplayName}</span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{log.description}</p>
          </div>

          {index === 0 && (
            <span className="absolute -left-[5px] top-0 h-2.5 w-2.5 rounded-full bg-indigo-600 ring-2 ring-white animate-pulse" />
          )}
        </div>
      ))}
    </div>
  );
}
