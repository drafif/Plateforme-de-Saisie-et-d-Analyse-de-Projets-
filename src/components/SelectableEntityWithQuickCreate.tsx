/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminSettings } from '../types';
import { ReferentialKey, addReferentialValue } from '../referentialUtils';
import { Plus, X } from 'lucide-react';

interface BaseQuickCreateProps {
  id: string;
  label: React.ReactNode;
  options: string[];
  settingsKey: ReferentialKey;
  settings: AdminSettings;
  onUpdateSettings: (settings: AdminSettings, options?: { silent?: boolean }) => void;
  canManage?: boolean;
}

interface SelectModeProps extends BaseQuickCreateProps {
  mode?: 'select';
  value: string;
  onChange: (value: string) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  selectClassName?: string;
}

interface MultiSelectModeProps extends BaseQuickCreateProps {
  mode: 'multiselect';
  selectedValues: string[];
  onToggle: (value: string) => void;
  description?: string;
}

export type SelectableEntityWithQuickCreateProps = SelectModeProps | MultiSelectModeProps;

function QuickCreateModal({
  title,
  inputId,
  onClose,
  onSubmit,
  error
}: {
  title: string;
  inputId: string;
  onClose: () => void;
  onSubmit: (value: string) => void;
  error: string | null;
}) {
  const [draft, setDraft] = useState('');

  const submitDraft = () => {
    onSubmit(draft);
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${inputId}-modal-title`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50">
          <h4 id={`${inputId}-modal-title`} className="text-sm font-bold text-slate-900">
            {title}
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pas de <form> : évite la soumission du formulaire projet parent (HTML interdit les forms imbriqués) */}
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
              Nouvelle valeur
            </label>
            <input
              id={inputId}
              type="text"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  submitDraft();
                }
              }}
              placeholder="Saisir la nouvelle entrée..."
              className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                error
                  ? 'border-red-400 focus:ring-red-100'
                  : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
              }`}
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={submitDraft}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function SelectableEntityWithQuickCreate(props: SelectableEntityWithQuickCreateProps) {
  const {
    id,
    label,
    options,
    settingsKey,
    settings,
    onUpdateSettings,
    canManage = false
  } = props;

  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const modalTitle =
    settingsKey === 'bilateralTypes'
      ? 'Nouveau type de projet bilatéral'
      : settingsKey === 'bilateralDomains'
        ? 'Nouveau domaine d\'intervention'
        : settingsKey === 'multilateralTypes'
          ? 'Nouveau type de projet multilatéral'
          : 'Nouveau groupe cible';

  const handleQuickCreate = (rawValue: string) => {
    const result = addReferentialValue(settings, settingsKey, rawValue);
    if (result.success === false) {
      setModalError(result.error);
      return;
    }
    onUpdateSettings(result.settings, { silent: true });
    setModalOpen(false);
    setModalError(null);

    if (props.mode === 'multiselect') {
      if (!props.selectedValues.includes(result.value)) {
        props.onToggle(result.value);
      }
    } else {
      props.onChange(result.value);
    }
  };

  const openModal = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setModalError(null);
    setModalOpen(true);
  };

  if (props.mode === 'multiselect') {
    const { selectedValues, onToggle, description } = props;
    return (
      <div className="space-y-2" id={id}>
        <div className="flex items-center justify-between gap-2">
          <label className="block text-sm font-medium text-slate-700">{label}</label>
          {canManage && (
            <button
              type="button"
              id={`${id}-quick-create-btn`}
              onClick={openModal}
              className="shrink-0 p-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer"
              title="Ajouter une nouvelle valeur"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
        {description && <p className="text-xs text-slate-500 mb-2">{description}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto p-3 bg-slate-50 border border-slate-100 rounded-lg">
          {options.map((option, i) => {
            const isChecked = selectedValues.includes(option);
            return (
              <div
                key={`${id}-opt-${i}`}
                onClick={() => onToggle(option)}
                className={`flex items-center gap-2.5 p-2 rounded-md border text-xs cursor-pointer select-none transition-all ${
                  isChecked
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  readOnly
                  tabIndex={-1}
                  className="h-3.5 w-3.5 text-indigo-600 rounded border-slate-350 focus:ring-0 pointer-events-none"
                />
                <span className="font-normal">{option}</span>
              </div>
            );
          })}
        </div>

        {modalOpen && (
          <QuickCreateModal
            title={modalTitle}
            inputId={`${id}-quick-create-input`}
            onClose={() => setModalOpen(false)}
            onSubmit={handleQuickCreate}
            error={modalError}
          />
        )}
      </div>
    );
  }

  const { value, onChange, error, helperText, required, selectClassName } = props;

  return (
    <div className="space-y-1.5" id={id}>
      <label htmlFor={`${id}-select`} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      <div className="flex items-start gap-2">
        <select
          id={`${id}-select`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={
            selectClassName ??
            `flex-1 text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
              error
                ? 'border-red-400 focus:ring-red-100'
                : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
            }`
          }
        >
          <option value="">-- Sélectionner un type --</option>
          {options.map((option, i) => (
            <option key={`${id}-${i}`} value={option}>
              {option}
            </option>
          ))}
        </select>
        {canManage && (
          <button
            type="button"
            id={`${id}-quick-create-btn`}
            onClick={openModal}
            className="shrink-0 p-2.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer mt-0"
            title="Ajouter une nouvelle valeur"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}

      {modalOpen && (
        <QuickCreateModal
          title={modalTitle}
          inputId={`${id}-quick-create-input`}
          onClose={() => setModalOpen(false)}
          onSubmit={handleQuickCreate}
          error={modalError}
        />
      )}
    </div>
  );
}
