/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Edit2, Trash2, Check, X, Lock } from 'lucide-react';
import { AdminSettings } from '../types';
import { addReferentialValue, toCanonicalKey, type ReferentialKey } from '../referentialUtils';
import { isValidCurrencyCode, normalizeCurrencyCode } from '../utils/currencyLabels';
import { platformApi } from '../services/platformApi';

export interface ManageReferentialModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  settingsKey: ReferentialKey;
  settings: AdminSettings;
  onUpdateSettings: (settings: AdminSettings, options?: { silent?: boolean }) => void;
  onValueAdded?: (value: string) => void;
  onValueRenamed?: (oldValue: string, newValue: string) => void;
  onValueDeleted?: (value: string) => void;
  inputIdPrefix?: string;
  /** Valeurs non supprimables ni renommables (ex. 'Autre') */
  protectedValues?: string[];
  /** Si vrai, affiche un avertissement de migration au lieu de bloquer quand count > 0 */
  migrateOnDelete?: boolean;
}

export default function ManageReferentialModal({
  isOpen,
  onClose,
  title,
  settingsKey,
  settings,
  onUpdateSettings,
  onValueAdded,
  onValueRenamed,
  onValueDeleted,
  inputIdPrefix = 'referential-manage',
  protectedValues = [],
  migrateOnDelete = false,
}: ManageReferentialModalProps) {
  const [newValue, setNewValue] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingVal, setEditingVal] = useState('');

  const list = settings[settingsKey];

  useEffect(() => {
    if (!isOpen) {
      setNewValue('');
      setAddError(null);
      setEditingIdx(null);
      setEditingVal('');
    }
  }, [isOpen]);

  const addValue = () => {
    const result = addReferentialValue(settings, settingsKey, newValue);
    if (result.success === false) {
      setAddError(result.error);
      return;
    }
    if (!result.wasExisting) {
      onUpdateSettings(result.settings, { silent: true });
    }
    setNewValue('');
    setAddError(null);
    onValueAdded?.(result.value);
  };

  const startEdit = (index: number, val: string) => {
    setEditingIdx(index);
    setEditingVal(val);
  };

  const saveEdit = (index: number) => {
    let trimmed = editingVal.trim();
    if (!trimmed) return;

    if (settingsKey === 'budgetCurrencies') {
      trimmed = normalizeCurrencyCode(trimmed);
      if (!isValidCurrencyCode(trimmed)) {
        alert('Code devise invalide : 3 lettres majuscules (ex. EUR, USD).');
        return;
      }
    }

    const exists = list.some((item, idx) => {
      if (idx === index) return false;
      if (settingsKey === 'budgetCurrencies') {
        return item.toUpperCase() === trimmed;
      }
      if (settingsKey === 'multilateralEmails') {
        return item.toLowerCase() === trimmed.toLowerCase();
      }
      return toCanonicalKey(item) === toCanonicalKey(trimmed);
    });
    if (exists) {
      alert('Cette valeur existe déjà dans la liste.');
      return;
    }

    const oldValue = list[index];
    const updatedArray = [...list];
    updatedArray[index] = trimmed;

    onUpdateSettings(
      {
        ...settings,
        [settingsKey]: updatedArray,
      },
      { silent: true }
    );
    setEditingIdx(null);
    if (oldValue !== trimmed) {
      onValueRenamed?.(oldValue, trimmed);
    }
  };

  const deleteValue = async (index: number, value: string) => {
    if (protectedValues.includes(value)) {
      alert(`"${value}" est une valeur protégée et ne peut pas être supprimée.`);
      return;
    }

    if (settingsKey === 'budgetCurrencies' && settings.budgetCurrencies.length <= 1) {
      alert('Au moins une devise doit rester disponible.');
      return;
    }

    let usageCount = 0;
    try {
      usageCount = await platformApi.checkReferentialValueUsage(settingsKey, value);
    } catch {
      // En cas d'erreur réseau, on bloque par précaution
      alert(`Impossible de vérifier l'usage de "${value}". Veuillez réessayer.`);
      return;
    }

    if (usageCount > 0 && !migrateOnDelete) {
      alert(
        `Impossible de supprimer "${value}" : cette valeur est utilisée par ${usageCount} projet${usageCount > 1 ? 's' : ''}.\nMettez d'abord ces projets à jour.`
      );
      return;
    }

    const confirmMsg = usageCount > 0 && migrateOnDelete
      ? `${usageCount} matériel${usageCount > 1 ? 's' : ''} sera${usageCount > 1 ? 'ont' : ''} migré${usageCount > 1 ? 's' : ''} vers "Autre".\nConfirmer la suppression de "${value}" ?`
      : `Êtes-vous sûr de vouloir supprimer "${value}" ?\nCette valeur ne sera plus disponible dans les nouveaux formulaires.`;

    if (!confirm(confirmMsg)) {
      return;
    }

    onUpdateSettings(
      {
        ...settings,
        [settingsKey]: list.filter((_, idx) => idx !== index),
      },
      { silent: true }
    );
    if (editingIdx === index) {
      setEditingIdx(null);
    }
    onValueDeleted?.(value);
  };

  if (!isOpen) {
    return null;
  }

  const addPlaceholder =
    settingsKey === 'budgetCurrencies'
      ? 'Nouveau code devise (ex. EUR)...'
      : 'Nouvelle entrée...';

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[min(90vh,640px)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${inputIdPrefix}-modal-title`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
          <div>
            <h4 id={`${inputIdPrefix}-modal-title`} className="text-sm font-bold text-slate-900">
              {title}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Ajoutez, modifiez ou supprimez des entrées sans quitter le formulaire.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="flex gap-2">
            <input
              id={`${inputIdPrefix}-add-input`}
              type="text"
              value={newValue}
              onChange={(e) => {
                setNewValue(e.target.value);
                setAddError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  addValue();
                }
              }}
              placeholder={addPlaceholder}
              className={`flex-1 text-sm bg-slate-50 border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                addError
                  ? 'border-red-400 focus:ring-red-100'
                  : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
              }`}
            />
            <button
              type="button"
              onClick={addValue}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 transition-colors flex items-center justify-center cursor-pointer shrink-0"
              title="Ajouter"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {addError && <p className="text-xs text-red-600 -mt-2">{addError}</p>}

          <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-72 overflow-y-auto">
            <AnimatePresence initial={false}>
              {list.length === 0 ? (
                <p className="text-xs text-slate-400 p-4 text-center">Aucun élément dans la liste.</p>
              ) : (
                list.map((item, idx) => (
                  <motion.div
                    key={`${settingsKey}-${item}-${idx}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-2.5 flex items-center justify-between gap-2 text-sm text-slate-700"
                  >
                    {editingIdx === idx ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingVal}
                          onChange={(e) => setEditingVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(idx);
                            if (e.key === 'Escape') setEditingIdx(null);
                          }}
                          className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs w-full focus:outline-none focus:border-indigo-500"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => saveEdit(idx)}
                          className="text-green-600 hover:bg-green-50 p-1 rounded cursor-pointer"
                          title="Enregistrer"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIdx(null)}
                          className="text-slate-400 hover:bg-slate-100 p-1 rounded cursor-pointer"
                          title="Annuler"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="font-normal truncate flex items-center gap-1.5">
                          {item}
                          {protectedValues.includes(item) && (
                            <Lock className="h-3 w-3 text-slate-400 shrink-0" title="Valeur protégée" />
                          )}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {!protectedValues.includes(item) && (
                            <button
                              type="button"
                              onClick={() => startEdit(idx, item)}
                              className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteValue(idx, item)}
                            disabled={protectedValues.includes(item)}
                            className={
                              protectedValues.includes(item)
                                ? 'text-slate-200 p-1 rounded cursor-not-allowed'
                                : 'text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer transition-colors'
                            }
                            title={protectedValues.includes(item) ? 'Valeur protégée — non supprimable' : 'Supprimer'}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
