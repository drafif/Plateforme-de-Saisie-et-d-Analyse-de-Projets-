/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  FileCheck,
  FilePlus,
  FileX,
  Loader2,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { platformApi } from '../../services/platformApi';
import {
  APPROVAL_FIELD_LABELS,
  formatApprovalDate as formatDate,
  formatApprovalError,
  getChangedFields,
  getEditableCreateFields,
  MIN_REJECT_NOTE_LENGTH,
  parseEditedFields,
  toEditableValue,
} from '../../utils/approvalFields';
import { DecisionDetails, RequestedChanges, SummaryTable } from '../approvals/ApprovalDetails';
import type { ApprovalActionType, ApprovalReviewNotes, ApprovalStatus, ProjectApprovalRequest } from '../../types';

// ─── Label maps ─────────────────────────────────────────────────────────────

const FIELD_LABELS = APPROVAL_FIELD_LABELS;

const ACTION_LABELS: Record<ApprovalActionType, string> = {
  CREATE: 'Création',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
};

const ACTION_COLORS: Record<ApprovalActionType, string> = {
  CREATE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPDATE: 'bg-blue-50 text-blue-700 border-blue-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_COLORS: Record<ApprovalStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_LABELS: Record<ApprovalStatus, string> = {
  PENDING: 'En attente',
  APPROVED: 'Approuvée',
  REJECTED: 'Rejetée',
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function ActionBadge({ type }: { type: ApprovalActionType }) {
  const Icon = type === 'CREATE' ? FilePlus : type === 'UPDATE' ? Edit3 : FileX;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-semibold ${ACTION_COLORS[type]}`}>
      <Icon className="h-3 w-3" />
      {ACTION_LABELS[type]}
    </span>
  );
}

function StatusBadge({ status }: { status: ApprovalStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-semibold ${STATUS_COLORS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

// ─── Payload display helpers ─────────────────────────────────────────────────

/** Libellés d'une liste d'activités ou de matériels, un par ligne. */
function describeEntities(val: unknown, describe: (item: Record<string, unknown>) => string): string {
  return Array.isArray(val) ? (val as Array<Record<string, unknown>>).map(describe).join('\n') : '';
}

function formatDay(val: unknown): string {
  return typeof val === 'string' ? val.slice(0, 10).split('-').reverse().join('/') : '';
}

const PROJECT_TYPE_LABELS: Record<string, string> = { bilateral: 'Bilatéral', multilateral: 'Multilatéral' };

function CreatePayloadSummary({ payload }: { payload: Record<string, unknown> }) {
  return (
    <SummaryTable
      rows={[
        { label: 'Type', value: PROJECT_TYPE_LABELS[String(payload.type)] ?? payload.type },
        { label: 'Nom', value: payload.name },
        { label: 'Acronyme', value: payload.acronym },
        { label: 'Pays', value: payload.country },
        { label: 'Partenaire tunisien', value: payload.tunisianPartner },
        { label: 'Partenaire étranger', value: payload.foreignPartner },
        { label: 'Programme', value: payload.programName },
        { label: 'Partenaire opérationnel', value: payload.implementationPartner },
        { label: 'Bailleur financier', value: payload.financialPartner },
        { label: 'Budget TND', value: payload.budgetTND },
        { label: 'Budget devise', value: payload.budgetDevise },
        { label: 'Devise', value: payload.budgetCurrencySymbol },
        { label: 'Date début', value: formatDay(payload.startDate) },
        { label: 'Date fin', value: formatDay(payload.endDate) },
        { label: 'Description', value: payload.description },
        { label: 'Résumé', value: payload.summary },
        { label: 'Objectif', value: payload.objective },
        { label: 'Résultats', value: payload.results },
        { label: 'Activités', value: describeEntities(payload.activities, (a) => String(a.label)) },
        { label: 'Matériels', value: describeEntities(payload.materials, (m) => `${m.label} × ${m.quantity}`) },
      ]}
    />
  );
}

function DeletePayloadSummary({ payload }: { payload: Record<string, unknown> }) {
  return (
    <SummaryTable
      rows={[
        { label: 'Code', value: payload.projectDisplayCode },
        { label: 'Nom', value: payload.projectName },
        { label: 'Type', value: PROJECT_TYPE_LABELS[String(payload.projectType)] ?? payload.projectType },
        { label: 'Activités supprimées', value: payload.activitiesCount },
        { label: 'Matériels supprimés', value: payload.materialsCount },
      ]}
    />
  );
}

/** Valeurs que l'admin peut corriger avant d'approuver. */
function getEditableValues(req: ProjectApprovalRequest): Record<string, unknown> {
  if (req.actionType === 'UPDATE') {
    return Object.fromEntries(getChangedFields(req.payload).map((c) => [c.field, c.after]));
  }
  return Object.fromEntries(getEditableCreateFields(req.payload.type).map((f) => [f, req.payload[f]]));
}

function EditField({
  field,
  value,
  onChange,
}: {
  field: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      aria-label={FIELD_LABELS[field] ?? field}
      rows={Math.min(8, Math.max(1, value.split('\n').length, Math.ceil(value.length / 50)))}
      className="w-full border border-slate-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

interface Props {
  /** Nombre de demandes en attente connu de l'application (actualisé périodiquement). */
  pendingApprovalCount: number;
  /** Appelé après chaque décision, pour rafraîchir projets et journal. */
  onDecision: () => void;
  onPendingCountChange: (count: number) => void;
}

type AdminAction = 'approve' | 'modify' | 'reject' | null;

export default function ProjectApprovalsPanel({ pendingApprovalCount, onDecision, onPendingCountChange }: Props) {
  const [requests, setRequests] = useState<ProjectApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<ApprovalStatus | 'ALL'>('PENDING');
  const [filterAction, setFilterAction] = useState<ApprovalActionType | 'ALL'>('ALL');
  const [selected, setSelected] = useState<ProjectApprovalRequest | null>(null);
  const [adminAction, setAdminAction] = useState<AdminAction>(null);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [approvalNote, setApprovalNote] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState<{ globalNote: string; fieldNotes: Record<string, string> }>({
    globalNote: '',
    fieldNotes: {},
  });
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const all = await platformApi.getApprovalRequests();
      setRequests(all);
      const pendingCount = all.filter((r) => r.status === 'PENDING').length;
      onPendingCountChange(pendingCount);
    } catch (e) {
      setLoadError(formatApprovalError(e, 'Chargement des demandes impossible'));
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  // Recharge aussi quand le nombre de demandes en attente change (nouvelle demande reçue)
  useEffect(() => {
    void loadRequests();
  }, [loadRequests, pendingApprovalCount]);

  const filtered = requests.filter((r) => {
    if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
    if (filterAction !== 'ALL' && r.actionType !== filterAction) return false;
    return true;
  });

  const openDetail = (req: ProjectApprovalRequest) => {
    setSelected(req);
    setAdminAction(null);
    setOverrides({});
    setApprovalNote('');
    setRejectNotes({ globalNote: '', fieldNotes: {} });
    setActionError(null);
  };

  const closeDetail = () => {
    setSelected(null);
    setAdminAction(null);
    setActionError(null);
  };

  const finishDecision = async () => {
    closeDetail();
    onDecision();
    await loadRequests();
  };

  const handleApprove = async () => {
    if (!selected) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await platformApi.approveApprovalRequest(selected.id);
      await finishDecision();
    } catch (e) {
      setActionError(formatApprovalError(e, 'Erreur lors de l\'approbation'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleModifyApprove = async () => {
    if (!selected) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const corrections = parseEditedFields(overrides, getEditableValues(selected));
      await platformApi.approveApprovalRequest(
        selected.id,
        Object.keys(corrections).length > 0 ? corrections : undefined,
        approvalNote.trim() || undefined
      );
      await finishDecision();
    } catch (e) {
      setActionError(formatApprovalError(e, 'Erreur lors de l\'approbation modifiée'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    if (rejectNotes.globalNote.trim().length < MIN_REJECT_NOTE_LENGTH) {
      setActionError(`La note globale est obligatoire (min ${MIN_REJECT_NOTE_LENGTH} caractères).`);
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const notes: ApprovalReviewNotes = {
        globalNote: rejectNotes.globalNote.trim(),
        fieldNotes: Object.keys(rejectNotes.fieldNotes).length > 0
          ? rejectNotes.fieldNotes
          : undefined,
      };
      await platformApi.rejectApprovalRequest(selected.id, notes);
      await finishDecision();
    } catch (e) {
      setActionError(formatApprovalError(e, 'Erreur lors du rejet'));
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">Demandes de validation</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {pendingCount > 0 ? (
              <span className="text-amber-600 font-semibold">{pendingCount} demande{pendingCount > 1 ? 's' : ''} en attente</span>
            ) : (
              'Aucune demande en attente'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadRequests()}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="flex items-center gap-1 text-xs font-medium text-slate-500">Statut :</div>
        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              filterStatus === s
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
            }`}
          >
            {s === 'ALL' ? 'Toutes' : STATUS_LABELS[s]}
            {s === 'PENDING' && pendingCount > 0 && (
              <span className="ml-1 bg-amber-500 text-white rounded-full px-1 text-[10px]">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
        <div className="w-px bg-slate-200 mx-1" />
        <div className="flex items-center gap-1 text-xs font-medium text-slate-500">Action :</div>
        {(['ALL', 'CREATE', 'UPDATE', 'DELETE'] as const).map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setFilterAction(a)}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              filterAction === a
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
            }`}
          >
            {a === 'ALL' ? 'Toutes' : ACTION_LABELS[a]}
          </button>
        ))}
      </div>

      {loadError && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {loadError}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <span className="text-sm">Chargement…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400">
          <FileCheck className="h-10 w-10 mb-2" />
          <p className="text-sm font-medium">Aucune demande correspondant aux filtres</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 overflow-hidden overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 font-semibold">
                <th className="px-4 py-2.5 text-left">Date</th>
                <th className="px-4 py-2.5 text-left">Utilisateur</th>
                <th className="px-4 py-2.5 text-left">Projet</th>
                <th className="px-4 py-2.5 text-left">Action</th>
                <th className="px-4 py-2.5 text-left">Statut</th>
                <th className="px-4 py-2.5 text-right">Détail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((req) => (
                <tr
                  key={req.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors"
                >
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {formatDate(req.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-slate-700 text-xs">
                    <div className="font-medium">{req.requester.firstName} {req.requester.lastName}</div>
                    <div className="text-slate-400">{req.requester.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-800 text-xs font-medium">
                    {req.projectName}
                    {req.project?.displayCode && (
                      <span className="ml-1 text-slate-400">({req.project.displayCode})</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <ActionBadge type={req.actionType} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={req.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(req)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        req.status === 'PENDING'
                          ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border-indigo-200'
                          : 'text-slate-600 bg-white hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {req.status === 'PENDING' ? 'Examiner' : 'Consulter'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={closeDetail} />
          <div className="relative w-full max-w-3xl bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh]">

            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50 rounded-t-xl shrink-0">
              <div className="flex items-center gap-3">
                <ActionBadge type={selected.actionType} />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{selected.projectName}</h4>
                  <p className="text-xs text-slate-500">
                    Par {selected.requester.firstName} {selected.requester.lastName} · {formatDate(selected.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.status} />
                <button
                  type="button"
                  onClick={closeDetail}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">

              {/* DELETE alert */}
              {selected.actionType === 'DELETE' && selected.status === 'PENDING' && (
                <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-red-700">Demande de suppression définitive</p>
                    <p className="text-xs text-red-600 mt-0.5">
                      L'approbation de cette demande entraînera la suppression irréversible du projet et de toutes ses données.
                    </p>
                  </div>
                </div>
              )}

              {/* Payload display */}
              {selected.actionType === 'UPDATE' && (
                <div>
                  <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
                    Champs sensibles modifiés
                  </h5>
                  <RequestedChanges
                    payload={selected.payload}
                    renderAfter={
                      adminAction === 'modify'
                        ? ({ field, after }) => (
                            <EditField
                              field={field}
                              value={overrides[field] ?? toEditableValue(after)}
                              onChange={(value) => setOverrides((o) => ({ ...o, [field]: value }))}
                            />
                          )
                        : undefined
                    }
                  />
                </div>
              )}

              {(selected.actionType === 'CREATE' || selected.actionType === 'DELETE') && (
                <div>
                  <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
                    {selected.actionType === 'CREATE' ? 'Données du nouveau projet' : 'Données du projet à supprimer'}
                  </h5>
                  {selected.actionType === 'CREATE' ? (
                    <CreatePayloadSummary payload={selected.payload} />
                  ) : (
                    <DeletePayloadSummary payload={selected.payload} />
                  )}
                </div>
              )}

              {/* Corrections admin avant approbation */}
              {adminAction === 'modify' && (
                <div className="space-y-3 p-4 bg-indigo-50/50 border border-indigo-200 rounded-lg">
                  {selected.actionType === 'CREATE' && (
                    <>
                      <h5 className="text-xs font-bold text-indigo-700 uppercase tracking-wide">Valeurs à corriger</h5>
                      {Object.entries(getEditableValues(selected)).map(([field, original]) => (
                        <div key={field}>
                          <p className="text-xs font-medium text-slate-600 mb-0.5">{FIELD_LABELS[field] ?? field}</p>
                          <EditField
                            field={field}
                            value={overrides[field] ?? toEditableValue(original)}
                            onChange={(value) => setOverrides((o) => ({ ...o, [field]: value }))}
                          />
                        </div>
                      ))}
                    </>
                  )}
                  <div>
                    <label htmlFor="approval-note" className="text-xs font-medium text-slate-700 mb-1 block">
                      Note pour l'utilisateur (facultative)
                    </label>
                    <textarea
                      id="approval-note"
                      rows={2}
                      maxLength={2000}
                      placeholder="Expliquez vos corrections…"
                      value={approvalNote}
                      onChange={(e) => setApprovalNote(e.target.value)}
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              {/* Reject notes form */}
              {adminAction === 'reject' && (
                <div className="space-y-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h5 className="text-xs font-bold text-red-700 uppercase tracking-wide">Motif du rejet</h5>
                  <div>
                    <label className="text-xs font-medium text-slate-700 mb-1 block">
                      Note globale <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Expliquez la raison du rejet…"
                      value={rejectNotes.globalNote}
                      onChange={(e) => setRejectNotes((n) => ({ ...n, globalNote: e.target.value }))}
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-red-400 resize-none"
                    />
                  </div>
                  {selected.actionType === 'UPDATE' && (
                    <>
                      <p className="text-xs text-slate-500">Notes par champ (optionnelles) :</p>
                      {getChangedFields(selected.payload).map(({ field }) => (
                        <div key={field}>
                          <label className="text-xs font-medium text-slate-600 mb-0.5 block">
                            {FIELD_LABELS[field] ?? field}
                          </label>
                          <input
                            type="text"
                            placeholder="Remarque sur ce champ…"
                            value={rejectNotes.fieldNotes[field] ?? ''}
                            onChange={(e) =>
                              setRejectNotes((n) => ({
                                ...n,
                                fieldNotes: { ...n.fieldNotes, [field]: e.target.value },
                              }))
                            }
                            className="w-full text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-400"
                          />
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}

              <DecisionDetails request={selected} />

              {actionError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {actionError}
                </div>
              )}
            </div>

            {/* Modal footer — actions */}
            {selected.status === 'PENDING' && (
              <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50 rounded-b-xl">
                {adminAction === null && (
                  <div className="flex items-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={handleApprove}
                      disabled={submitting}
                      className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ThumbsUp className="h-4 w-4" />}
                      Approuver
                    </button>
                    {selected.actionType !== 'DELETE' && (
                      <button
                        type="button"
                        onClick={() => { setAdminAction('modify'); setOverrides({}); }}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                        Modifier & Approuver
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAdminAction('reject')}
                      className="flex items-center gap-1.5 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <ThumbsDown className="h-4 w-4" />
                      Rejeter
                    </button>
                    <button
                      type="button"
                      onClick={closeDetail}
                      className="ml-auto text-sm text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      Fermer
                    </button>
                  </div>
                )}

                {adminAction === 'modify' && (
                  <div className="flex items-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={handleModifyApprove}
                      disabled={submitting}
                      className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Confirmer & Approuver
                    </button>
                    <button
                      type="button"
                      onClick={() => { setAdminAction(null); setOverrides({}); }}
                      className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronDown className="h-4 w-4" />
                      Annuler
                    </button>
                    <span className="text-xs text-slate-400 ml-auto">
                      Modifiez les valeurs, puis confirmez. L'utilisateur verra vos corrections.
                    </span>
                  </div>
                )}

                {adminAction === 'reject' && (
                  <div className="flex items-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={submitting || rejectNotes.globalNote.trim().length < MIN_REJECT_NOTE_LENGTH}
                      className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ThumbsDown className="h-4 w-4" />}
                      Confirmer le rejet
                    </button>
                    <button
                      type="button"
                      onClick={() => { setAdminAction(null); setRejectNotes({ globalNote: '', fieldNotes: {} }); }}
                      className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                      Annuler
                    </button>
                    <span className="text-xs text-red-500 ml-auto">Note globale obligatoire (min {MIN_REJECT_NOTE_LENGTH} caractères).</span>
                  </div>
                )}
              </div>
            )}

            {selected.status !== 'PENDING' && (
              <div className="shrink-0 px-5 py-3 border-t border-slate-100 bg-slate-50 rounded-b-xl flex justify-end">
                <button
                  type="button"
                  onClick={closeDetail}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
