/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { isActivityWithinProjectPeriod, normalizeActivityBeneficiaries } from '../data';
import { mergeDashboardVisibility } from '../dashboard/dashboardVisibilityCatalog';
import type {
  ActivityBilateral,
  ActivityMultilateral,
  AdminSettings,
  ApprovalProjectRef,
  ApprovalRequester,
  ApprovalReviewNotes,
  AuditLogEntry,
  Material,
  Project,
  ProjectApprovalRequest,
  ProjectBilateral,
  ProjectMultilateral,
  User,
} from '../types';

export interface ApiActivity {
  id: string;
  projectId: string;
  activityIndex: number;
  label: string;
  status: 'planifiee' | 'realisee';
  beneficiaries: unknown;
  result: string | null;
  startDate: string | null;
  endDate: string | null;
}

export interface ApiMaterial {
  id: string;
  projectId: string;
  reference: string;
  label: string;
  quantity: number;
  price: string | number;
  beneficiary?: string;
}

export interface ApiProject {
  id: string;
  displayCode?: string;
  type: 'bilateral' | 'multilateral';
  name: string;
  startDate: string;
  endDate: string;
  durationString: string;
  budgetTND?: string | number | null;
  budgetDevise?: string | number | null;
  budgetCurrencySymbol?: string | null;
  createdAt: string;
  acronym?: string | null;
  description?: string | null;
  projectTypeBilateral?: string | null;
  continent?: string | null;
  country?: string | null;
  tunisianPartner?: string | null;
  foreignPartner?: string | null;
  domainsBilateral?: string[] | null;
  acronymMultilateral?: string | null;
  programName?: string | null;
  localizationType?: 'national' | 'local' | null;
  governorate?: string | null;
  delegation?: string | null;
  municipality?: string | null;
  implementationPartner?: string | null;
  financialPartner?: string | null;
  projectManager?: string | null;
  contactName?: string | null;
  responsibleDepartment?: string | null;
  emailMultilateral?: string | null;
  projectTypeMultilateral?: string | null;
  targetGroups?: string[] | null;
  summary?: string | null;
  objective?: string | null;
  results?: string[] | null;
  completionPercentage?: number | null;
  activities?: ApiActivity[];
  materials?: ApiMaterial[];
}

export interface ApiAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userDisplayName: string;
  actionType: AuditLogEntry['actionType'];
  projectId: string | null;
  projectLabel: string | null;
  description: string;
}

export interface ApiUser {
  id: string;
  lastName: string;
  firstName: string;
  position: string;
  profile: 'admin' | 'user';
  email: string;
  active: boolean;
}

function decimalToNumber(value: string | number | null | undefined): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function toIsoDateTime(value: string): string {
  if (value.includes('T')) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toISOString();
  }
  return `${value}T12:00:00.000Z`;
}

function mapActivityStatusToUi(status: 'planifiee' | 'realisee'): 'planifiée' | 'réalisée' {
  return status === 'realisee' ? 'réalisée' : 'planifiée';
}

function mapActivityStatusToApi(status: 'planifiée' | 'réalisée'): 'planifiee' | 'realisee' {
  return status === 'réalisée' ? 'realisee' : 'planifiee';
}

function mapActivity(act: ApiActivity): ActivityBilateral {
  const status = mapActivityStatusToUi(act.status);
  return {
    id: act.id,
    index: act.activityIndex,
    label: act.label,
    status,
    beneficiaries: normalizeActivityBeneficiaries(act.beneficiaries, status),
    result: act.result ?? '',
    startDate: act.startDate?.slice(0, 10) ?? '',
    endDate: act.endDate?.slice(0, 10) ?? '',
  };
}

function mapMaterial(mat: ApiMaterial): Material {
  const price = decimalToNumber(mat.price) ?? 0;
  return {
    id: mat.id,
    reference: mat.reference,
    label: mat.label,
    quantity: mat.quantity,
    price,
    beneficiary: mat.beneficiary ?? 'Autre',
  };
}

export function mapApiProject(raw: ApiProject): Project {
  const activities = (raw.activities ?? []).map(mapActivity);
  const materials = (raw.materials ?? []).map(mapMaterial);
  const startDate = raw.startDate.slice(0, 10);
  const endDate = raw.endDate.slice(0, 10);

  if (raw.type === 'bilateral') {
    const project: ProjectBilateral = {
      id: raw.id,
      displayCode: raw.displayCode ?? undefined,
      type: 'bilateral',
      name: raw.name,
      acronym: raw.acronym ?? undefined,
      description: raw.description ?? undefined,
      projectType: raw.projectTypeBilateral ?? '',
      continent: raw.continent ?? '',
      country: raw.country ?? '',
      startDate,
      endDate,
      durationString: raw.durationString,
      tunisianPartner: raw.tunisianPartner ?? '',
      foreignPartner: raw.foreignPartner ?? '',
      domains: (raw.domainsBilateral as string[] | null) ?? [],
      budgetTND: decimalToNumber(raw.budgetTND),
      budgetDevise: decimalToNumber(raw.budgetDevise),
      budgetCurrencySymbol: raw.budgetCurrencySymbol ?? undefined,
      activities: activities as ActivityBilateral[],
      materials,
      createdAt: raw.createdAt,
    };
    return project;
  }

  const project: ProjectMultilateral = {
    id: raw.id,
    displayCode: raw.displayCode ?? undefined,
    type: 'multilateral',
    name: raw.name,
    acronym: raw.acronymMultilateral ?? undefined,
    programName: raw.programName ?? undefined,
    localizationType: raw.localizationType ?? 'national',
    governorate: raw.governorate ?? undefined,
    delegation: raw.delegation ?? undefined,
    municipality: raw.municipality ?? undefined,
    implementationPartner: raw.implementationPartner ?? '',
    financialPartner: raw.financialPartner ?? '',
    budgetTND: decimalToNumber(raw.budgetTND) ?? 0,
    budgetDevise: decimalToNumber(raw.budgetDevise),
    budgetCurrencySymbol: raw.budgetCurrencySymbol ?? undefined,
    projectManager: raw.projectManager ?? '',
    contactName: raw.contactName ?? '',
    responsibleDepartment: raw.responsibleDepartment ?? '',
    email: raw.emailMultilateral ?? '',
    projectType: raw.projectTypeMultilateral ?? '',
    targetGroups: (raw.targetGroups as string[] | null) ?? [],
    startDate,
    endDate,
    durationString: raw.durationString,
    summary: raw.summary ?? '',
    objective: raw.objective ?? '',
    results: (raw.results as string[] | null) ?? [],
    activities: activities as ActivityMultilateral[],
    completionPercentage: raw.completionPercentage ?? 0,
    materials,
    createdAt: raw.createdAt,
  };
  return project;
}

export function mapApiAuditLog(raw: ApiAuditLog): AuditLogEntry {
  return {
    id: raw.id,
    timestamp: raw.timestamp,
    userId: raw.userId,
    userDisplayName: raw.userDisplayName,
    actionType: raw.actionType,
    projectId: raw.projectId,
    projectLabel: raw.projectLabel,
    description: raw.description,
  };
}

export function mapApiUser(raw: ApiUser): User {
  return {
    id: raw.id,
    lastName: raw.lastName,
    firstName: raw.firstName,
    position: raw.position,
    profile: raw.profile,
    email: raw.email,
    password: '',
    active: raw.active,
  };
}

const DEFAULT_BUDGET_CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD'];

function mergeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export function mapAdminSettings(raw: AdminSettings): AdminSettings {
  const budgetCurrencies =
    Array.isArray(raw.budgetCurrencies) && raw.budgetCurrencies.length > 0
      ? raw.budgetCurrencies
      : DEFAULT_BUDGET_CURRENCIES;

  return {
    ...raw,
    budgetCurrencies,
    tunisianPartners: mergeStringArray(raw.tunisianPartners),
    foreignPartners: mergeStringArray(raw.foreignPartners),
    implementationPartners: mergeStringArray(raw.implementationPartners),
    financialPartners: mergeStringArray(raw.financialPartners),
    projectManagers: mergeStringArray(raw.projectManagers),
    contactNames: mergeStringArray(raw.contactNames),
    responsibleDepartments: mergeStringArray(raw.responsibleDepartments),
    multilateralEmails: mergeStringArray(raw.multilateralEmails),
    materialBeneficiaries: (() => {
      const arr = mergeStringArray(raw.materialBeneficiaries);
      return arr.length > 0 ? arr : ['Autre'];
    })(),
    dashboardVisibility: mergeDashboardVisibility(raw.dashboardVisibility),
  };
}

export function projectToApiPayload(project: Project): Record<string, unknown> {
  const base = {
    name: project.name,
    startDate: toIsoDateTime(project.startDate),
    endDate: toIsoDateTime(project.endDate),
    budgetDevise: project.budgetDevise,
    budgetCurrencySymbol: project.budgetCurrencySymbol,
  };

  if (project.type === 'bilateral') {
    return {
      ...base,
      type: 'bilateral',
      acronym: project.acronym,
      description: project.description,
      projectType: project.projectType,
      continent: project.continent,
      country: project.country,
      tunisianPartner: project.tunisianPartner,
      foreignPartner: project.foreignPartner,
      domains: project.domains,
      budgetTND: project.budgetTND,
    };
  }

  return {
    ...base,
    type: 'multilateral',
    budgetTND: project.budgetTND,
    acronym: project.acronym,
    programName: project.programName,
    localizationType: project.localizationType,
    governorate: project.governorate,
    delegation: project.delegation,
    municipality: project.municipality,
    implementationPartner: project.implementationPartner,
    financialPartner: project.financialPartner,
    projectManager: project.projectManager,
    contactName: project.contactName,
    responsibleDepartment: project.responsibleDepartment,
    email: project.email,
    projectType: project.projectType,
    targetGroups: project.targetGroups,
    summary: project.summary,
    objective: project.objective,
    results: project.results,
    completionPercentage: project.completionPercentage,
  };
}

const CLEARABLE_FIELDS = {
  bilateral: ['budgetTND', 'budgetDevise', 'budgetCurrencySymbol', 'acronym', 'description'],
  multilateral: [
    'budgetDevise', 'budgetCurrencySymbol', 'acronym', 'programName',
    'governorate', 'delegation', 'municipality',
  ],
} as const;

/** Payload de modification : un champ facultatif vidé est envoyé à `null` (absent = inchangé côté API). */
export function projectToUpdatePayload(project: Project): Record<string, unknown> {
  const payload = projectToApiPayload(project);
  for (const field of CLEARABLE_FIELDS[project.type]) {
    payload[field] = payload[field] ?? null;
  }
  return payload;
}

export function activityToApiPayload(
  activity: ActivityBilateral | ActivityMultilateral
): Record<string, unknown> {
  return {
    label: activity.label.trim(),
    status: mapActivityStatusToApi(activity.status),
    beneficiaries: normalizeActivityBeneficiaries(activity.beneficiaries, activity.status),
    result: activity.result.trim() || null,
    startDate: activity.startDate ? toIsoDateTime(activity.startDate) : null,
    endDate: activity.endDate ? toIsoDateTime(activity.endDate) : null,
  };
}

/** Changements d'activités à enregistrer avec, ou juste avant, une nouvelle période de projet. */
export interface ActivityPeriodPlan {
  /** Activités retirées du formulaire et situées hors de la nouvelle période. */
  removedIds: string[];
  /** Activités repassées en planifiée, dont les dates peuvent alors être futures ou vides. */
  reopened: Array<{ id: string; payload: Record<string, unknown> }>;
  activityDates: Array<{ id: string; startDate: unknown; endDate: unknown }>;
}

/** Seules les activités que la nouvelle période laisserait dehors sont concernées. */
export function planActivityPeriodChanges(
  project: Project,
  serverActivities: ApiActivity[]
): ActivityPeriodPlan {
  const plan: ActivityPeriodPlan = { removedIds: [], reopened: [], activityDates: [] };
  for (const raw of serverActivities) {
    const server = mapActivity(raw);
    if (
      isActivityWithinProjectPeriod(
        server.startDate, server.endDate, project.startDate, project.endDate
      )
    ) continue;

    const edited = project.activities.find((a) => a.id === server.id);
    if (!edited) {
      plan.removedIds.push(server.id);
      continue;
    }
    const { status, beneficiaries, startDate, endDate } = activityToApiPayload(edited);
    if (server.status === 'réalisée' && edited.status === 'planifiée') {
      plan.reopened.push({ id: server.id, payload: { status, beneficiaries } });
    }
    plan.activityDates.push({ id: server.id, startDate, endDate });
  }
  return plan;
}

export function activityMatchesApiPayload(
  server: ApiActivity,
  payload: ReturnType<typeof activityToApiPayload>
): boolean {
  return JSON.stringify(activityToApiPayload(mapActivity(server))) === JSON.stringify(payload);
}

export function materialToApiPayload(material: Material): Record<string, unknown> {
  const price = material.price > 0 ? material.price : 0.01;
  return {
    reference: material.reference,
    label: material.label,
    quantity: material.quantity,
    price,
    beneficiary: material.beneficiary || 'Autre',
  };
}

export function materialMatchesApiPayload(
  server: ApiMaterial,
  payload: ReturnType<typeof materialToApiPayload>
): boolean {
  const serverPrice = decimalToNumber(server.price) ?? 0;
  const payloadPrice = typeof payload.price === 'number' ? payload.price : Number(payload.price);
  return (
    server.reference === payload.reference &&
    server.label === payload.label &&
    server.quantity === payload.quantity &&
    Math.abs(serverPrice - payloadPrice) < 0.000_001 &&
    (server.beneficiary ?? 'Autre') === (payload.beneficiary as string || 'Autre')
  );
}

export function isPersistedEntityId(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id
  );
}

export function mapApprovalRequest(raw: unknown): ProjectApprovalRequest {
  const r = raw as Record<string, unknown>;
  return {
    id: r.id as string,
    requestedBy: r.requestedBy as string,
    projectId: (r.projectId as string | null) ?? null,
    projectName: r.projectName as string,
    actionType: r.actionType as ProjectApprovalRequest['actionType'],
    status: r.status as ProjectApprovalRequest['status'],
    payload: (r.payload as Record<string, unknown>) ?? {},
    reviewedBy: (r.reviewedBy as string | null) ?? null,
    reviewedAt: (r.reviewedAt as string | null) ?? null,
    reviewNotes: (r.reviewNotes as ApprovalReviewNotes | null) ?? null,
    requesterSeenAt: (r.requesterSeenAt as string | null) ?? null,
    createdAt: r.createdAt as string,
    updatedAt: r.updatedAt as string,
    requester: r.requester as ApprovalRequester,
    reviewer: (r.reviewer as ApprovalRequester | null) ?? null,
    project: (r.project as ApprovalProjectRef | null) ?? null,
  };
}
