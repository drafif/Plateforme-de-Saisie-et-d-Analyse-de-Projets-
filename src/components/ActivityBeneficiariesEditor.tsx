/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PREDEFINED_BENEFICIARIES } from '../data';
import type { ActivityBeneficiary, ActivityStatus } from '../types';
import {
  formatHeadcount,
  getActivityTotals,
  getBeneficiaryGap
} from '../utils/activityBeneficiaries';
import GapBadge from './GapBadge';

interface ActivityBeneficiariesEditorProps {
  status: ActivityStatus;
  beneficiaries: ActivityBeneficiary[];
  onChange: (beneficiaries: ActivityBeneficiary[]) => void;
  idPrefix: string;
  error?: string;
}

function HeadcountInput({ id, label, value, min, onChange }: {
  id: string;
  label: string;
  value: number | null;
  min: number;
  onChange: (value: number | null) => void;
}) {
  return (
    <input
      id={id}
      type="number"
      min={min}
      step={1}
      aria-label={label}
      value={value ?? ''}
      onChange={(e) => {
        const n = parseInt(e.target.value, 10);
        onChange(Number.isNaN(n) ? null : Math.max(0, n));
      }}
      className="w-full max-w-28 text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
    />
  );
}

/** Valeur du select ouvrant la saisie libre ; jamais enregistrée. */
const OTHER_OPTION = '__other__';

/** Saisie des effectifs : prévus tant que l'activité est planifiée, puis réels avec écart calculé. */
export default function ActivityBeneficiariesEditor({
  status,
  beneficiaries,
  onChange,
  idPrefix,
  error
}: ActivityBeneficiariesEditorProps) {
  const [selectedType, setSelectedType] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [addError, setAddError] = useState('');
  const done = status === 'réalisée';
  const totals = getActivityTotals(beneficiaries);

  const hasLabel = (label: string) =>
    beneficiaries.some((b) => b.label.trim().toLowerCase() === label.toLowerCase());

  const handleAdd = () => {
    const label = (selectedType === OTHER_OPTION ? customLabel : selectedType).trim();
    if (!label) {
      setAddError('Indiquez un type de bénéficiaire.');
      return;
    }
    if (hasLabel(label)) {
      setAddError('Ce type est déjà dans la liste.');
      return;
    }
    // Un type ajouté à la réalisation n'était pas prévu
    onChange([...beneficiaries, { label, planned: done ? 0 : null, actual: null }]);
    setSelectedType('');
    setCustomLabel('');
    setAddError('');
  };

  const update = (index: number, patch: Partial<ActivityBeneficiary>) =>
    onChange(beneficiaries.map((b, i) => (i === index ? { ...b, ...patch } : b)));

  return (
    <div className="space-y-2">
      {beneficiaries.length > 0 && (
        <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[11px] text-slate-500 bg-slate-50">
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Prévu {!done && <span className="text-red-500">*</span>}</th>
                {done && <th className="px-3 py-2 font-semibold">Réel <span className="text-red-500">*</span></th>}
                {done && <th className="px-3 py-2 font-semibold">Écart</th>}
                <th className="w-10"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {beneficiaries.map((b, index) => (
                <tr key={b.label} className="border-t border-slate-100">
                  <td className="px-3 py-2 text-slate-800 break-words">
                    {b.label}
                    {done && b.planned === 0 && <span className="text-slate-400"> (non prévu)</span>}
                  </td>
                  <td className="px-3 py-2">
                    {done ? (
                      <span
                        className="text-slate-600"
                        title={b.planned === null
                          ? 'Prévu inconnu : activité réalisée avant le suivi prévu / réel'
                          : "Verrouillé : repassez l'activité en planifiée pour le corriger"}
                      >
                        {formatHeadcount(b.planned)}
                      </span>
                    ) : (
                      <HeadcountInput
                        id={`${idPrefix}-planned-${index}`}
                        label={`Effectif prévu : ${b.label}`}
                        min={1}
                        value={b.planned}
                        onChange={(planned) => update(index, { planned })}
                      />
                    )}
                  </td>
                  {done && (
                    <td className="px-3 py-2">
                      <HeadcountInput
                        id={`${idPrefix}-actual-${index}`}
                        label={`Effectif réel : ${b.label}`}
                        min={0}
                        value={b.actual}
                        onChange={(actual) => update(index, { actual })}
                      />
                    </td>
                  )}
                  {done && <td className="px-3 py-2"><GapBadge value={getBeneficiaryGap(b)} /></td>}
                  <td className="px-2 py-2 text-right">
                    {/* Un type prévu reste listé une fois l'activité réalisée : son réel peut être 0 */}
                    {(!done || !b.planned) && (
                      <button
                        type="button"
                        id={`${idPrefix}-remove-${index}`}
                        onClick={() => onChange(beneficiaries.filter((_, i) => i !== index))}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        aria-label={`Supprimer ${b.label}`}
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-800">
                <td className="px-3 py-2">Total</td>
                <td className="px-3 py-2">{formatHeadcount(totals.planned)}</td>
                {done && <td className="px-3 py-2">{formatHeadcount(totals.actual)}</td>}
                {done && <td className="px-3 py-2"><GapBadge value={totals.gap} /></td>}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex items-center gap-2">
        <select
          id={`${idPrefix}-new-type`}
          value={selectedType}
          aria-label="Type de bénéficiaire à ajouter"
          onChange={(e) => {
            setSelectedType(e.target.value);
            setCustomLabel('');
            setAddError('');
          }}
          className="flex-1 min-w-0 max-w-sm text-xs bg-white border border-slate-200 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="">Choisir un type...</option>
          {PREDEFINED_BENEFICIARIES.filter((label) => !hasLabel(label)).map((label) => (
            <option key={label} value={label}>{label}</option>
          ))}
          <option value={OTHER_OPTION}>Autre...</option>
        </select>
        {selectedType === OTHER_OPTION && (
          <input
            id={`${idPrefix}-new-label`}
            type="text"
            autoFocus
            value={customLabel}
            placeholder="Préciser le type..."
            aria-label="Autre type de bénéficiaire"
            onChange={(e) => {
              setCustomLabel(e.target.value);
              setAddError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            className="flex-1 min-w-0 max-w-sm text-xs bg-white border border-slate-200 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        )}
        <button
          type="button"
          id={`${idPrefix}-add`}
          onClick={handleAdd}
          className="text-xs font-semibold px-3 py-2 bg-indigo-50 text-indigo-700 rounded-md hover:bg-indigo-100 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Ajouter
        </button>
      </div>
      {addError && <p className="text-xs text-red-600">{addError}</p>}
    </div>
  );
}
