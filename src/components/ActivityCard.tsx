/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ActivityStatus } from '../types';
import {
  computeBeneficiaryTotals,
  formatHeadcount,
  toBeneficiaryRows
} from '../utils/activityBeneficiaries';
import {
  type ActivityDraft,
  getActivityFieldErrors,
  todayInTunis
} from '../utils/activityValidation';
import ActivityBeneficiariesEditor from './ActivityBeneficiariesEditor';

interface ActivityCardProps {
  key?: string;
  activity: ActivityDraft;
  /** `activity` (bilatéral) ou `mul-activity` (multilatéral). */
  idPrefix: string;
  position: number;
  project: { startDate: string; endDate: string };
  showErrors: boolean;
  onChange: (patch: Partial<ActivityDraft>) => void;
  onRemove: () => void;
}

const STATUS_OPTIONS: Array<{ value: ActivityStatus; label: string; activeClass: string }> = [
  { value: 'planifiée', label: 'Planifiée', activeClass: 'bg-amber-50 text-amber-800 border-amber-300' },
  { value: 'réalisée', label: 'Réalisée', activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300' }
];

const LABEL_CLASS = 'block text-[11px] font-semibold text-slate-500 uppercase';

const inputClass = (error?: string) =>
  `w-full text-xs bg-white border rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
    error ? 'border-red-400' : 'border-slate-200'
  }`;

const Required = () => <span className="text-red-500">*</span>;

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-xs text-red-600">{message}</p> : null;

/** Saisie d'une activité, commune aux projets bilatéraux et multilatéraux. */
export default function ActivityCard({
  activity,
  idPrefix,
  position,
  project,
  showErrors,
  onChange,
  onRemove
}: ActivityCardProps) {
  const [confirmReopen, setConfirmReopen] = useState(false);
  const done = activity.status === 'réalisée';
  const errors = showErrors ? getActivityFieldErrors(activity, project) : {};
  const id = (field: string) => `${idPrefix}-${field}-${position}`;

  const today = todayInTunis();
  const maxDate = done && (!project.endDate || project.endDate > today) ? today : project.endDate;

  const reopen = () => {
    setConfirmReopen(false);
    onChange({
      status: 'planifiée',
      beneficiaries: activity.beneficiaries.map((b) => ({ ...b, actual: null }))
    });
  };

  const handleStatus = (status: ActivityStatus) => {
    if (status === activity.status) return;
    if (status === 'réalisée') onChange({ status });
    else if (activity.beneficiaries.some((b) => b.actual !== null)) setConfirmReopen(true);
    else reopen();
  };

  return (
    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 hover:border-slate-200 transition-all">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Référence</span>
          <span className="h-7 min-w-[2rem] px-2 font-bold text-xs bg-slate-200 text-slate-700 rounded-md flex items-center justify-center font-mono">
            {activity.index}
          </span>
          <span className="text-[10px] text-slate-400 italic">(auto)</span>
        </div>
        <button
          id={`btn-remove-${idPrefix}-${position}`}
          type="button"
          onClick={onRemove}
          className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
          title="Supprimer l'activité"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-12 space-y-1">
          <label htmlFor={id('label')} className={LABEL_CLASS}>Libellé <Required /></label>
          <input
            id={id('label')}
            type="text"
            maxLength={1000}
            placeholder="Ex: Formation aux outils numériques..."
            value={activity.label}
            onChange={(e) => onChange({ label: e.target.value })}
            className={inputClass(errors.label)}
          />
          <FieldError message={errors.label} />
        </div>

        <div className="md:col-span-4 space-y-1">
          <span className={LABEL_CLASS}>État</span>
          <div role="group" aria-label="État de l'activité" className="flex gap-1.5">
            {STATUS_OPTIONS.map(({ value, label, activeClass }) => (
              <button
                key={value}
                id={id(value === 'réalisée' ? 'status-done' : 'status-planned')}
                type="button"
                aria-pressed={activity.status === value}
                onClick={() => handleStatus(value)}
                className={`flex-1 text-xs font-semibold p-2 border rounded-md transition-colors cursor-pointer ${
                  activity.status === value
                    ? activeClass
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {([
          ['startDate', 'start', 'Début', project.startDate],
          ['endDate', 'end', 'Fin', activity.startDate || project.startDate]
        ] as const).map(([field, idField, label, min]) => (
          <div key={field} className="md:col-span-4 space-y-1">
            <label htmlFor={id(idField)} className={LABEL_CLASS}>{label} {done && <Required />}</label>
            <input
              id={id(idField)}
              type="date"
              value={activity[field]}
              min={min || undefined}
              max={maxDate || undefined}
              onChange={(e) => onChange({ [field]: e.target.value })}
              onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
              className={inputClass(errors[field])}
            />
            <FieldError message={errors[field]} />
          </div>
        ))}

        {confirmReopen && (
          <div role="alert" className="md:col-span-12 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-2">
            <p>Repasser l'activité en planifiée effacera les effectifs réels saisis.</p>
            <div className="flex gap-2">
              <button
                id={id('reopen-confirm')}
                type="button"
                onClick={reopen}
                className="font-semibold px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md cursor-pointer"
              >
                Effacer et repasser
              </button>
              <button
                type="button"
                onClick={() => setConfirmReopen(false)}
                className="font-semibold px-3 py-1.5 bg-white border border-amber-200 rounded-md hover:bg-amber-100 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        <div className="md:col-span-12 space-y-1">
          <label htmlFor={id('result')} className={LABEL_CLASS}>Résultat associé {done && <Required />}</label>
          <input
            id={id('result')}
            type="text"
            placeholder="Ex: 150 jeunes formés aux compétences numériques..."
            value={activity.result}
            onChange={(e) => onChange({ result: e.target.value })}
            className={inputClass(errors.result)}
          />
          <FieldError message={errors.result} />
        </div>

        <div className="md:col-span-12 space-y-1">
          <span className={LABEL_CLASS}>
            {done ? 'Bénéficiaires : prévu, réel et écart' : 'Bénéficiaires prévus'}
          </span>
          <ActivityBeneficiariesEditor
            status={activity.status}
            beneficiaries={activity.beneficiaries}
            onChange={(beneficiaries) => onChange({ beneficiaries })}
            idPrefix={id('beneficiary')}
            error={errors.beneficiaries}
          />
        </div>
      </div>
    </div>
  );
}

/** Effectifs des activités réalisées du projet, sous la liste des activités. */
export function ActivityTotalsSummary({ activities }: { activities: ActivityDraft[] }) {
  const { actual, planned } = computeBeneficiaryTotals(toBeneficiaryRows(activities));
  return (
    <div className="flex justify-end pt-2 border-t border-slate-100">
      <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 flex flex-wrap gap-x-4 gap-y-1">
        <span>Activités réalisées</span>
        <span>Bénéficiaires réels : <strong className="text-indigo-700">{formatHeadcount(actual)}</strong></span>
        <span>Prévus : <strong className="text-indigo-700">{formatHeadcount(planned)}</strong></span>
      </div>
    </div>
  );
}
