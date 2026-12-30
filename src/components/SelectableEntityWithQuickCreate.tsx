/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AdminSettings } from '../types';
import { ReferentialKey } from '../referentialUtils';
import { Plus } from 'lucide-react';
import ManageReferentialModal from './ManageReferentialModal';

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
  /** Valeur du projet en cours de modification : reste proposée même hors référentiel. */
  originalValue?: string;
  onChange: (value: string) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  selectClassName?: string;
}

interface MultiSelectModeProps extends BaseQuickCreateProps {
  mode: 'multiselect';
  selectedValues: string[];
  /** Valeurs du projet en cours de modification : restent proposées même hors référentiel. */
  originalValues?: string[];
  onToggle: (value: string) => void;
  description?: string;
  error?: string;
}

export type SelectableEntityWithQuickCreateProps = SelectModeProps | MultiSelectModeProps;

function referentialManageTitle(settingsKey: ReferentialKey): string {
  switch (settingsKey) {
    case 'bilateralTypes':
      return 'Types de projets bilatéraux';
    case 'bilateralDomains':
      return "Domaines d'intervention bilatéraux";
    case 'multilateralTypes':
      return 'Types de projets multilatéraux';
    case 'multilateralTargetGroups':
      return 'Groupes cibles multilatéraux';
    case 'budgetCurrencies':
      return 'Devises budgétaires';
    case 'tunisianPartners':
      return 'Partenaires tunisiens';
    case 'foreignPartners':
      return 'Partenaires étrangers';
    case 'implementationPartners':
      return 'Partenaires de mise en œuvre';
    case 'financialPartners':
      return 'Partenaires financiers';
    case 'projectManagers':
      return 'Chefs de projet';
    case 'contactNames':
      return 'Contacts';
    case 'responsibleDepartments':
      return 'Départements responsables';
    case 'multilateralEmails':
      return 'Emails multilatéraux';
    default:
      return 'Gestion de la liste';
  }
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

  const modalTitle = referentialManageTitle(settingsKey);

  const handleValueAdded = (value: string) => {
    // Si la valeur existait déjà (doublon canonique), on la sélectionne silencieusement
    if (props.mode === 'multiselect') {
      if (!props.selectedValues.includes(value)) {
        props.onToggle(value);
      }
    } else {
      props.onChange(value);
    }
  };

  const handleValueRenamed = (oldValue: string, newValue: string) => {
    if (props.mode === 'multiselect') {
      if (props.selectedValues.includes(oldValue)) {
        props.onToggle(oldValue);
        if (!props.selectedValues.includes(newValue)) {
          props.onToggle(newValue);
        }
      }
    } else if (props.value === oldValue) {
      props.onChange(newValue);
    }
  };

  const handleValueDeleted = (value: string) => {
    if (props.mode === 'multiselect') {
      if (props.selectedValues.includes(value)) {
        props.onToggle(value);
      }
    } else if (props.value === value) {
      props.onChange('');
    }
  };

  const openModal = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setModalOpen(true);
  };

  const manageModal = modalOpen ? (
    <ManageReferentialModal
      isOpen={modalOpen}
      onClose={() => setModalOpen(false)}
      title={modalTitle}
      settingsKey={settingsKey}
      settings={settings}
      onUpdateSettings={onUpdateSettings}
      onValueAdded={handleValueAdded}
      onValueRenamed={handleValueRenamed}
      onValueDeleted={handleValueDeleted}
      inputIdPrefix={`${id}-referential`}
    />
  ) : null;

  if (props.mode === 'multiselect') {
    const { selectedValues, originalValues = [], onToggle, description, error } = props;
    const outsideOptions = [...new Set([...originalValues, ...selectedValues])].filter(
      (v) => !options.includes(v)
    );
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
              title="Gérer la liste (ajouter, modifier, supprimer)"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
        {description && <p className="text-xs text-slate-500 mb-2">{description}</p>}

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto p-3 bg-slate-50 border rounded-lg ${
            error ? 'border-red-400' : 'border-slate-100'
          }`}
        >
          {[...outsideOptions, ...options].map((option, i) => {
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
                <span className="font-normal">
                  {option}
                  {i < outsideOptions.length && ' (hors référentiel)'}
                </span>
              </div>
            );
          })}
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}

        {manageModal}
      </div>
    );
  }

  const { value, originalValue, onChange, error, helperText, selectClassName } = props;
  const outsideOptions = [...new Set([originalValue, value])].filter(
    (v): v is string => Boolean(v) && !options.includes(v as string)
  );

  return (
    <div className="space-y-1.5" id={id}>
      <label htmlFor={`${id}-select`} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="flex items-start gap-2">
        <select
          id={`${id}-select`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={
            selectClassName ??
            `flex-1 min-w-0 text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
              error
                ? 'border-red-400 focus:ring-red-100'
                : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
            }`
          }
        >
          <option value="">-- Sélectionner --</option>
          {outsideOptions.map((option) => (
            <option key={`${id}-outside-${option}`} value={option}>
              {option} (hors référentiel)
            </option>
          ))}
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
            title="Gérer la liste (ajouter, modifier, supprimer)"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}

      {manageModal}
    </div>
  );
}
