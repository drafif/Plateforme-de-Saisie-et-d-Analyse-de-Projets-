/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  APPROVAL_FIELD_LABELS,
  diffApprovalValues,
  formatApprovalDate,
  formatApprovalValue,
  getChangedFields,
} from '../../utils/approvalFields';
import type { ProjectApprovalRequest } from '../../types';

/** Une des deux versions d'une valeur, avec sa part modifiée surlignée. */
export function DiffValue({ before, after, side }: { before: unknown; after: unknown; side: 'before' | 'after' }) {
  const hidden = side === 'before' ? 'added' : 'removed';
  return (
    <span className="whitespace-pre-wrap break-words text-slate-700">
      {diffApprovalValues(before, after)
        .filter((part) => part.type !== hidden)
        .map((part, i) => {
          if (part.type === 'removed') {
            return <del key={i} className="bg-red-100 text-red-800 rounded-sm">{part.text}</del>;
          }
          if (part.type === 'added') {
            return <ins key={i} className="bg-emerald-100 text-emerald-800 font-semibold rounded-sm no-underline">{part.text}</ins>;
          }
          return <span key={i}>{part.text}</span>;
        })}
    </span>
  );
}

interface ComparisonRow {
  field: string;
  before: unknown;
  after: unknown;
}

export function ComparisonTable({
  rows,
  beforeLabel,
  afterLabel,
  renderAfter,
}: {
  rows: ComparisonRow[];
  beforeLabel: string;
  afterLabel: string;
  /** Remplace l'affichage de la seconde valeur (ex. champ de saisie). */
  renderAfter?: (row: ComparisonRow) => React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 overflow-x-auto bg-white">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
            <th className="px-3 py-2 font-semibold w-32">Champ</th>
            <th className="px-3 py-2 font-semibold">{beforeLabel}</th>
            <th className="px-3 py-2 font-semibold">{afterLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.field} className="border-b border-slate-100 last:border-0 align-top">
              <td className="px-3 py-2 text-slate-500 font-medium bg-slate-50">
                {APPROVAL_FIELD_LABELS[row.field] ?? row.field}
              </td>
              <td className="px-3 py-2">
                <DiffValue before={row.before} after={row.after} side="before" />
              </td>
              <td className="px-3 py-2">
                {renderAfter ? renderAfter(row) : <DiffValue before={row.before} after={row.after} side="after" />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Champs qu'une demande de modification change réellement, avant → après. */
export function RequestedChanges({
  payload,
  renderAfter,
}: {
  payload: Record<string, unknown>;
  renderAfter?: (row: ComparisonRow) => React.ReactNode;
}) {
  const rows = getChangedFields(payload);
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500 italic">Aucun champ sensible modifié.</p>;
  }
  return (
    <ComparisonTable
      rows={rows}
      beforeLabel="Valeur avant"
      afterLabel="Valeur demandée"
      renderAfter={renderAfter}
    />
  );
}

/** Décision rendue : auteur, date, corrections de l'admin et notes. */
export function DecisionDetails({ request }: { request: ProjectApprovalRequest }) {
  if (request.status === 'PENDING') return null;
  const approved = request.status === 'APPROVED';
  const notes = request.reviewNotes;
  const corrections = Object.entries(notes?.adminChanges ?? {});
  const fieldNotes = Object.entries(notes?.fieldNotes ?? {}).filter(([, note]) => note);

  return (
    <div
      className={`p-3 border rounded-lg space-y-2 text-xs bg-white ${approved ? 'border-emerald-200' : 'border-red-200'}`}
    >
      <p className={`font-semibold ${approved ? 'text-emerald-700' : 'text-red-700'}`}>
        {approved ? 'Approuvée' : 'Rejetée'}
        {corrections.length > 0 && ' avec corrections'}
        {request.reviewer && ` par ${request.reviewer.firstName} ${request.reviewer.lastName}`}
        {request.reviewedAt && ` le ${formatApprovalDate(request.reviewedAt)}`}
      </p>
      {corrections.length > 0 && (
        <ComparisonTable
          rows={corrections.map(([field, change]) => ({ field, before: change.requested, after: change.final }))}
          beforeLabel="Valeur demandée"
          afterLabel="Valeur retenue"
        />
      )}
      {notes?.globalNote && (
        <p className="text-slate-700 whitespace-pre-wrap">
          <span className="font-medium text-slate-500">{approved ? 'Note' : 'Motif du rejet'} : </span>
          {notes.globalNote}
        </p>
      )}
      {fieldNotes.map(([field, note]) => (
        <p key={field} className="text-slate-600">
          <span className="font-medium text-slate-500">{APPROVAL_FIELD_LABELS[field] ?? field} : </span>
          {note}
        </p>
      ))}
    </div>
  );
}

/** Lignes « libellé / valeur » ; les valeurs absentes sont omises. */
export function SummaryTable({ rows }: { rows: Array<{ label: string; value: unknown }> }) {
  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <table className="w-full text-sm">
        <tbody>
          {rows
            .map((r) => ({ label: r.label, text: formatApprovalValue(r.value) }))
            .filter((r) => r.text !== '—')
            .map((r) => (
              <tr key={r.label} className="border-b border-slate-100 last:border-0">
                <td className="px-3 py-2 text-slate-500 font-medium w-40 bg-slate-50">{r.label}</td>
                <td className="px-3 py-2 text-slate-800 whitespace-pre-wrap">{r.text}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
