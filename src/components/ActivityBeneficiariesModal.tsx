/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Users, X, Edit3 } from 'lucide-react';
import { ActivityBeneficiary } from '../types';
import { PREDEFINED_BENEFICIARIES, getActivityBeneficiaryTotal } from '../data';

interface ActivityBeneficiariesModalProps {
  beneficiaries: ActivityBeneficiary[];
  onChange: (beneficiaries: ActivityBeneficiary[]) => void;
  inputIdPrefix: string;
}

export default function ActivityBeneficiariesModal({
  beneficiaries,
  onChange,
  inputIdPrefix
}: ActivityBeneficiariesModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ActivityBeneficiary[]>([]);
  const [selectedPredefined, setSelectedPredefined] = useState('');
  const [predefinedCount, setPredefinedCount] = useState('1');
  const [customLabel, setCustomLabel] = useState('');
  const [customCount, setCustomCount] = useState('1');

  useEffect(() => {
    if (isOpen) {
      setDraft(beneficiaries.map((b) => ({ ...b })));
      setSelectedPredefined('');
      setPredefinedCount('1');
      setCustomLabel('');
      setCustomCount('1');
    }
  }, [isOpen, beneficiaries]);

  const activityTotal = getActivityBeneficiaryTotal({ beneficiaries });
  const draftTotal = draft.reduce((sum, b) => sum + b.count, 0);

  const availablePredefined = PREDEFINED_BENEFICIARIES.filter(
    (label) => !draft.some((b) => b.label.toLowerCase() === label.toLowerCase())
  );

  const parseCount = (value: string) => Math.max(1, parseInt(value, 10) || 1);

  const handleAddEntry = (label: string, countValue: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    if (draft.some((b) => b.label.toLowerCase() === trimmed.toLowerCase())) {
      alert('Ce bénéficiaire est déjà associé à cette activité.');
      return;
    }
    setDraft([...draft, { label: trimmed, count: parseCount(countValue) }]);
  };

  const handleUpdateCount = (index: number, countValue: string) => {
    const updated = [...draft];
    updated[index] = { ...updated[index], count: parseCount(countValue) };
    setDraft(updated);
  };

  const handleUpdateLabel = (index: number, label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    const duplicate = draft.some((b, i) => i !== index && b.label.toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      alert('Un bénéficiaire avec ce libellé existe déjà.');
      return;
    }
    const updated = [...draft];
    updated[index] = { ...updated[index], label: trimmed };
    setDraft(updated);
  };

  const handleRemove = (index: number) => {
    setDraft(draft.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const invalidEntry = draft.some((b) => !b.label.trim() || b.count < 1);
    if (invalidEntry) {
      alert('Chaque bénéficiaire doit avoir un libellé et un effectif positif.');
      return;
    }
    onChange(draft);
    setIsOpen(false);
  };

  return (
    <>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5 min-h-[28px]">
          {beneficiaries.length === 0 ? (
            <span className="text-[11px] text-slate-400 italic">Aucun bénéficiaire associé</span>
          ) : (
            beneficiaries.map((beneficiary) => (
              <span
                key={`${inputIdPrefix}-chip-${beneficiary.label}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-100 rounded-md text-[11px] font-medium"
              >
                {beneficiary.label}
                <span className="text-indigo-500 font-bold">×{beneficiary.count}</span>
              </span>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-500">
            Sous-total activité : <strong className="text-indigo-700">{activityTotal}</strong> bénéficiaire(s)
          </span>
          <button
            type="button"
            id={`${inputIdPrefix}-open-modal`}
            onClick={() => setIsOpen(true)}
            className="text-xs font-semibold px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Gérer les bénéficiaires
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
          />
          <div
            id={`${inputIdPrefix}-modal`}
            className="relative w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-600" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Gestion des bénéficiaires</h4>
                  <p className="text-[11px] text-slate-500">Ajouter, modifier les effectifs ou supprimer des bénéficiaires.</p>
                </div>
              </div>
              <button
                type="button"
                id={`${inputIdPrefix}-close-modal`}
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
              {draft.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                  Aucun bénéficiaire pour cette activité.
                </div>
              ) : (
                <div className="space-y-2">
                  {draft.map((beneficiary, index) => (
                    <div
                      key={`${inputIdPrefix}-draft-${index}`}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-100 rounded-lg p-2.5"
                    >
                      <div className="col-span-6">
                        <input
                          id={`${inputIdPrefix}-label-${index}`}
                          type="text"
                          value={beneficiary.label}
                          onChange={(e) => handleUpdateLabel(index, e.target.value)}
                          className="w-full text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                      <div className="col-span-4">
                        <input
                          id={`${inputIdPrefix}-count-${index}`}
                          type="number"
                          min={1}
                          value={beneficiary.count}
                          onChange={(e) => handleUpdateCount(index, e.target.value)}
                          className="w-full text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <button
                          type="button"
                          id={`${inputIdPrefix}-remove-${index}`}
                          onClick={() => handleRemove(index)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <p className="text-[11px] font-semibold text-slate-600 uppercase">Ajouter depuis la liste</p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    id={`${inputIdPrefix}-predefined-select`}
                    value={selectedPredefined}
                    onChange={(e) => setSelectedPredefined(e.target.value)}
                    className="flex-1 min-w-[180px] text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none"
                  >
                    <option value="">Choisir...</option>
                    {availablePredefined.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <input
                    id={`${inputIdPrefix}-predefined-count`}
                    type="number"
                    min={1}
                    value={predefinedCount}
                    onChange={(e) => setPredefinedCount(e.target.value)}
                    className="w-20 text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none"
                    title="Effectif"
                  />
                  <button
                    type="button"
                    id={`${inputIdPrefix}-add-predefined`}
                    disabled={!selectedPredefined}
                    onClick={() => {
                      handleAddEntry(selectedPredefined, predefinedCount);
                      setSelectedPredefined('');
                      setPredefinedCount('1');
                    }}
                    className="text-xs font-semibold px-2.5 py-1.5 bg-indigo-50 text-indigo-700 rounded-md hover:bg-indigo-100 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="text-[11px] font-semibold text-slate-600 uppercase">Ajouter un bénéficiaire personnalisé</p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id={`${inputIdPrefix}-custom-label`}
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Libellé du bénéficiaire..."
                    className="flex-1 min-w-[180px] text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none"
                  />
                  <input
                    id={`${inputIdPrefix}-custom-count`}
                    type="number"
                    min={1}
                    value={customCount}
                    onChange={(e) => setCustomCount(e.target.value)}
                    className="w-20 text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none"
                    title="Effectif"
                  />
                  <button
                    type="button"
                    id={`${inputIdPrefix}-add-custom`}
                    disabled={!customLabel.trim()}
                    onClick={() => {
                      handleAddEntry(customLabel, customCount);
                      setCustomLabel('');
                      setCustomCount('1');
                    }}
                    className="text-xs font-semibold px-2.5 py-1.5 bg-emerald-50 text-emerald-700 rounded-md hover:bg-emerald-100 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-600">
                Total activité : <strong className="text-indigo-700">{draftTotal}</strong> bénéficiaire(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id={`${inputIdPrefix}-cancel-modal`}
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-white transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  id={`${inputIdPrefix}-save-modal`}
                  onClick={handleSave}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
