import type { ActivityStatus } from '@prisma/client';
import { beneficiaryKey, type StoredBeneficiary } from './activityBeneficiaries';

type DateValue = Date | string | null | undefined;

export interface ActivityState {
  status: ActivityStatus;
  beneficiaries: StoredBeneficiary[];
  result?: string | null;
  startDate?: DateValue;
  endDate?: DateValue;
}

export interface ProjectPeriod {
  startDate: Date | string;
  endDate: Date | string;
}

export interface ActivityIssue {
  path: 'result' | 'startDate' | 'endDate' | 'beneficiaries';
  message: string;
}

export function toDay(value: DateValue): string | null {
  return value ? new Date(value).toISOString().slice(0, 10) : null;
}

/** Jour courant en Tunisie (le serveur tourne en UTC). */
function today(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Tunis',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Règles propres à l'activité, indépendantes du projet. */
export function getActivityIssues(activity: ActivityState): ActivityIssue[] {
  const issues: ActivityIssue[] = [];
  const start = toDay(activity.startDate);
  const end = toDay(activity.endDate);
  const done = activity.status === 'realisee';

  if (start && end && start > end) {
    issues.push({ path: 'endDate', message: 'Date fin doit être après date début' });
  }

  const labels = activity.beneficiaries.map((b) => beneficiaryKey(b.label));
  if (new Set(labels).size < labels.length) {
    issues.push({ path: 'beneficiaries', message: 'Un type de bénéficiaire est saisi deux fois' });
  }

  if (!done) {
    if (activity.beneficiaries.some((b) => !b.planned)) {
      issues.push({
        path: 'beneficiaries',
        message: 'Effectif prévu positif obligatoire pour chaque type de bénéficiaire',
      });
    }
    return issues;
  }

  if (!start) {
    issues.push({ path: 'startDate', message: 'Date de début obligatoire pour une activité réalisée' });
  }
  if (!end) {
    issues.push({ path: 'endDate', message: 'Date de fin obligatoire pour une activité réalisée' });
  } else if (end > today()) {
    issues.push({
      path: 'endDate',
      message: 'Une activité réalisée ne peut pas avoir une date de fin future',
    });
  }
  if (!activity.result?.trim()) {
    issues.push({ path: 'result', message: 'Résultat obligatoire pour une activité réalisée' });
  }
  if (activity.beneficiaries.some((b) => b.actual === null)) {
    issues.push({
      path: 'beneficiaries',
      message: 'Effectif réel obligatoire pour chaque type de bénéficiaire (0 accepté)',
    });
  }
  return issues;
}

/** Chaque date renseignée est contrôlée, même si l'autre est vide. */
export function isWithinPeriod(
  activity: { startDate?: DateValue; endDate?: DateValue },
  project: ProjectPeriod
): boolean {
  const projectStart = toDay(project.startDate)!;
  const projectEnd = toDay(project.endDate)!;
  return [toDay(activity.startDate), toDay(activity.endDate)].every(
    (day) => !day || (day >= projectStart && day <= projectEnd)
  );
}

export function assertActivityRules(activity: ActivityState, project: ProjectPeriod): void {
  const messages = getActivityIssues(activity).map((issue) => issue.message);
  if (!isWithinPeriod(activity, project)) {
    messages.push(
      `Les dates de l'activité doivent être incluses dans la période du projet (${toDay(project.startDate)} → ${toDay(project.endDate)})`
    );
  }
  if (messages.length > 0) throw new Error(messages.join('. '));
}

export function assertActivitiesWithinPeriod(
  activities: Array<{ label: string; startDate?: DateValue; endDate?: DateValue }>,
  project: ProjectPeriod
): void {
  const outside = activities.filter((a) => !isWithinPeriod(a, project));
  if (outside.length === 0) return;
  const list = outside
    .map((a) => `« ${a.label} » (${toDay(a.startDate) ?? '—'} → ${toDay(a.endDate) ?? '—'})`)
    .join(', ');
  throw new Error(`Activités hors de la période du projet : ${list}`);
}

/** Une fois l'activité réalisée, le prévu ne bouge plus. */
export function assertPlannedUnchanged(
  previous: StoredBeneficiary[],
  next: StoredBeneficiary[]
): void {
  const before = new Map(previous.map((b) => [beneficiaryKey(b.label), b.planned]));
  const after = new Map(next.map((b) => [beneficiaryKey(b.label), b.planned]));
  const changed = [...after].some(([key, planned]) =>
    before.has(key) ? before.get(key) !== planned : Boolean(planned)
  );
  const removed = [...before].some(([key, planned]) => Boolean(planned) && !after.has(key));

  if (changed || removed) {
    throw new Error(
      "L'effectif prévu est verrouillé pour une activité réalisée. Repassez-la en planifiée pour le corriger"
    );
  }
}
