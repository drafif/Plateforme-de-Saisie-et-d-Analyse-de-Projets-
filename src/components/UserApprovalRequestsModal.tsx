/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Edit3,
  FileCheck,
  FilePlus,
  FileX,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { platformApi } from '../services/platformApi';
import {
  APPROVAL_FIELD_LABELS,
  formatApprovalError,
  parseEditedValue,
  toEditableValue,
} from '../utils/approvalFields';
import type { ApprovalActionType, ApprovalStatus, ProjectApprovalRequest } from '../types';

// ─── Label maps ──────────────────────────────────────────────────────────────

const FIELD_LABELS = APPROVAL_FIELD_LABELS;

const ACTION_LABELS: Record<ApprovalActionType, string> = {
  CREATE: 'Création',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
};

const ACTION_ICONS: Record<ApprovalActionType, React.ComponentType<{ className?: string }>> = {
  CREATE: FilePlus,
  UPDATE: Edit3,
  DELETE: FileX,
};

const ACTION_COLORS: Record<ApprovalActionType, string> = {
  CREATE: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  UPDATE: 'text-blue-600 bg-blue-50 border-blue-200',
  DELETE: 'text-red-600 bg-red-50 border-red-200',
};

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function StatusChip({ status }: { status: ApprovalStatus }) {
  if (status === 'PENDING') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold bg-amber-50 text-amber-700 border-amber-200">
        <Clock className="h-3 w-3" />
        En attente
      </span>
    );
  }
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200">
        <CheckCircle className="h-3 w-3" />
        Approuvée
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold bg-red-50 text-red-700 border-red-200">
      <XCircle className="h-3 w-3" />
      Rejetée
    </span>
  );
}

// ─── Resubmit form for UPDATE requests ───────────────────────────────────────

function UpdateResubmitForm({
  request,
  onSuccess,
  onCancel,
}: {
  request: ProjectApprovalRequest;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const proposed = (request.payload.proposedValues ?? {}) as Record<string, unknown>;
  const previous = (request.payload.previousValues ?? {}) as Record<string, unknown>;
  const fieldNotes = request.reviewNotes?.fieldNotes ?? {};

  const [fields, setFields] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const [k, v] of Object.entries(proposed)) {
      init[k] = toEditableValue(v);
    }
    return init;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const updatedProposed: Record<string, unknown> = { ...proposed };
      for (const k of Object.keys(fields)) {
        updatedProposed[k] = parseEditedValue(k, fields[k]);
      }
      const newPayload: Record<string, unknown> = {
        previousValues: previous,
        proposedValues: updatedProposed,
      };
      await platformApi.resubmitApprovalRequest(request.id, newPayload);
      onSuccess();
    } catch (e) {
      setError(formatApprovalError(e, 'Erreur lors de la re-soumission'));
    } finally {
      setSubmitting(false);
    }
  };

  const fieldKeys = Object.keys(proposed);

  return (
    <div className="space-y-4">
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
        <p className="font-semibold mb-1">Remarque de l'administrateur :</p>
        <p>{request.reviewNotes?.globalNote}</p>
      </div>

      <div className="space-y-3">
        {fieldKeys.map((field) => (
          <div key={field} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              {FIELD_LABELS[field] ?? field}
            </label>
            <div className="text-xs text-slate-400 mb-1">
              Valeur actuelle : <span className="text-slate-600">{String(previous[field] ?? '—')}</span>
            </div>
            <textarea
              rows={Array.isArray(proposed[field]) ? 3 : 1}
              value={fields[field] ?? ''}
              onChange={(e) => setFields((f) => ({ ...f, [field]: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {fieldNotes[field] && (
              <p className="text-xs text-red-600 flex items-start gap-1 mt-0.5">
                <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                {fieldNotes[field]}
              </p>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Re-soumettre
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}

// ─── Resubmit form for CREATE requests ───────────────────────────────────────

function CreateResubmitForm({
  request,
  onSuccess,
  onCancel,
}: {
  request: ProjectApprovalRequest;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const originalPayload = request.payload;
  const isBilateral = originalPayload.type === 'bilateral';

  const sensitiveFields = isBilateral
    ? ['name', 'acronym', 'budgetTND', 'budgetDevise', 'description']
    : ['name', 'acronym', 'programName', 'budgetTND', 'budgetDevise', 'summary', 'objective'];

  const fieldNotes = request.reviewNotes?.fieldNotes ?? {};

  const [fields, setFields] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of sensitiveFields) {
      init[f] = toEditableValue(originalPayload[f]);
    }
    return init;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const updatedPayload = { ...originalPayload };
      for (const k of Object.keys(fields)) {
        // Budget facultatif laissé vide : champ omis (le budget TND reste obligatoire en multilatéral)
        const isOptionalBudget = k === 'budgetDevise' || (k === 'budgetTND' && isBilateral);
        if (isOptionalBudget && !fields[k].trim()) {
          delete updatedPayload[k];
        } else {
          updatedPayload[k] = parseEditedValue(k, fields[k]);
        }
      }
      await platformApi.resubmitApprovalRequest(request.id, updatedPayload);
      onSuccess();
    } catch (e) {
      setError(formatApprovalError(e, 'Erreur lors de la re-soumission'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
        <p className="font-semibold mb-1">Remarque de l'administrateur :</p>
        <p>{request.reviewNotes?.globalNote}</p>
      </div>

      <div className="space-y-3">
        {sensitiveFields.map((field) => (
          <div key={field} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              {FIELD_LABELS[field] ?? field}
            </label>
            {field === 'summary' || field === 'description' || field === 'objective' ? (
              <textarea
                rows={3}
                value={fields[field] ?? ''}
                onChange={(e) => setFields((f) => ({ ...f, [field]: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            ) : (
              <input
                type="text"
                value={fields[field] ?? ''}
                onChange={(e) => setFields((f) => ({ ...f, [field]: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
            {fieldNotes[field] && (
              <p className="text-xs text-red-600 flex items-start gap-1 mt-0.5">
                <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                {fieldNotes[field]}
              </p>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Re-soumettre
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────

interface Props {
  onClose: () => void;
  onCountChange: (pending: number, rejected: number) => void;
}

export default function UserApprovalRequestsModal({ onClose, onCountChange }: Props) {
  const [requests, setRequests] = useState<ProjectApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<ApprovalStatus | 'ALL'>('ALL');
  const [resubmittingId, setResubmittingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const all = await platformApi.getApprovalRequests();
      setRequests(all);
      onCountChange(
        all.filter((r) => r.status === 'PENDING').length,
        all.filter((r) => r.status === 'REJECTED').length
      );
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    setActionError(null);
    try {
      await platformApi.cancelApprovalRequest(id);
      await loadRequests();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Erreur lors de l\'annulation');
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = requests.filter((r) => filterStatus === 'ALL' || r.status === filterStatus);

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[85vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50 rounded-t-xl shrink-0">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Mes demandes en cours</h3>
            <div className="flex items-center gap-2 mt-0.5">
              {pendingCount > 0 && (
                <span className="text-xs font-semibold text-amber-600">{pendingCount} en attente</span>
              )}
              {rejectedCount > 0 && (
                <span className="text-xs font-semibold text-red-600">{rejectedCount} rejetée{rejectedCount > 1 ? 's' : ''}</span>
              )}
              {pendingCount === 0 && rejectedCount === 0 && (
                <span className="text-xs text-slate-400">Aucune demande active</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadRequests()}
              disabled={loading}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Actualiser"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex border-b border-slate-100 bg-slate-50 px-5 shrink-0">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilterStatus(s)}
              className={`pb-2 pt-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                filterStatus === s
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              {s === 'ALL' ? 'Toutes' : s === 'PENDING' ? 'En attente' : s === 'APPROVED' ? 'Approuvées' : 'Rejetées'}
              {s === 'PENDING' && pendingCount > 0 && (
                <span className="ml-1 bg-amber-500 text-white rounded-full px-1 text-[9px]">{pendingCount}</span>
              )}
              {s === 'REJECTED' && rejectedCount > 0 && (
                <span className="ml-1 bg-red-500 text-white rounded-full px-1 text-[9px]">{rejectedCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {actionError && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {actionError}
              <button type="button" onClick={() => setActionError(null)} className="ml-auto cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Chargement…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <FileCheck className="h-10 w-10 mb-2" />
              <p className="text-sm font-medium">Aucune demande à afficher</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((req) => {
                const Icon = ACTION_ICONS[req.actionType];
                const isResubmitting = resubmittingId === req.id;
                const isCancelling = cancellingId === req.id;

                return (
                  <div
                    key={req.id}
                    className={`rounded-xl border p-4 ${
                      req.status === 'REJECTED'
                        ? 'border-red-200 bg-red-50/40'
                        : req.status === 'PENDING'
                        ? 'border-amber-200 bg-amber-50/30'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {/* Request header */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-semibold ${ACTION_COLORS[req.actionType]}`}>
                          <Icon className="h-3 w-3" />
                          {ACTION_LABELS[req.actionType]}
                        </span>
                        <StatusChip status={req.status} />
                      </div>
                      <span className="text-xs text-slate-400 shrink-0">{formatDate(req.createdAt)}</span>
                    </div>

                    <p className="text-sm font-semibold text-slate-800 mb-1">{req.projectName}</p>

                    {/* Rejection notes */}
                    {req.status === 'REJECTED' && req.reviewNotes && !isResubmitting && (
                      <div className="mt-2 p-3 bg-white border border-red-200 rounded-lg space-y-1.5">
                        <p className="text-xs font-semibold text-red-700 flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" />
                          Motif du rejet :
                        </p>
                        <p className="text-xs text-slate-700">{req.reviewNotes.globalNote}</p>
                        {req.reviewNotes.fieldNotes && Object.keys(req.reviewNotes.fieldNotes).length > 0 && (
                          <div className="pt-1 space-y-0.5">
                            {Object.entries(req.reviewNotes.fieldNotes).map(([f, note]) => (
                              <div key={f} className="text-xs text-slate-600">
                                <span className="font-medium text-slate-500">{FIELD_LABELS[f] ?? f} : </span>
                                {note}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Resubmit form */}
                    {isResubmitting && req.actionType === 'UPDATE' && (
                      <div className="mt-3">
                        <UpdateResubmitForm
                          request={req}
                          onSuccess={async () => { setResubmittingId(null); await loadRequests(); }}
                          onCancel={() => setResubmittingId(null)}
                        />
                      </div>
                    )}

                    {isResubmitting && req.actionType === 'CREATE' && (
                      <div className="mt-3">
                        <CreateResubmitForm
                          request={req}
                          onSuccess={async () => { setResubmittingId(null); await loadRequests(); }}
                          onCancel={() => setResubmittingId(null)}
                        />
                      </div>
                    )}

                    {/* Action buttons */}
                    {!isResubmitting && (
                      <div className="flex items-center gap-2 mt-3">
                        {req.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => void handleCancel(req.id)}
                            disabled={isCancelling}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isCancelling ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            Annuler la demande
                          </button>
                        )}
                        {req.status === 'REJECTED' && req.actionType !== 'DELETE' && (
                          <button
                            type="button"
                            onClick={() => setResubmittingId(req.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Corriger & Re-soumettre
                          </button>
                        )}
                        {req.status === 'REJECTED' && req.actionType === 'DELETE' && (
                          <p className="text-xs text-slate-400 italic">
                            Les demandes de suppression rejetées ne peuvent pas être re-soumises.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
