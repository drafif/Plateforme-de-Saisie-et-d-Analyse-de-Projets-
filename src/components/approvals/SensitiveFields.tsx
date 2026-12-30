/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Lock } from 'lucide-react';
import { APPROVAL_FIELD_LABELS } from '../../utils/approvalFields';

/** Signale un champ appliqué seulement après validation par l'administrateur. */
export function SensitiveFieldBadge({ changed }: { changed: boolean }) {
  return (
    <span
      title="Ce champ sera appliqué après validation par l'administrateur"
      className={`ml-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold align-middle ${
        changed ? 'bg-amber-500 text-white border-amber-500' : 'bg-amber-50 text-amber-700 border-amber-200'
      }`}
    >
      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
      {changed ? 'Modifié – à valider' : 'Validation admin'}
    </span>
  );
}

export function ApprovalNotice({ isEdit }: { isEdit: boolean }) {
  return (
    <p className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg flex items-start gap-2">
      <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      {isEdit
        ? "Les champs marqués « Validation admin » seront appliqués après validation par l'administrateur. Les autres sont enregistrés immédiatement."
        : "Ce nouveau projet sera créé après validation par l'administrateur."}
    </p>
  );
}

/** Récapitulatif affiché au-dessus du bouton d'enregistrement. */
export function PendingFieldsSummary({ fields }: { fields: string[] }) {
  if (fields.length === 0) return null;
  const labels = fields.map((field) => APPROVAL_FIELD_LABELS[field] ?? field).join(', ');
  return (
    <p role="status" className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg">
      {fields.length === 1
        ? '1 champ sera soumis à validation : '
        : `${fields.length} champs seront soumis à validation : `}
      <strong>{labels}</strong>
    </p>
  );
}
