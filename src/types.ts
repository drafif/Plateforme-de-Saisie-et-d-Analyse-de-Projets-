/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ActivityBeneficiary {
  label: string;
  count: number;
}

export interface ActivityBilateral {
  id: string; // unique ID
  index: number; // auto-incremented reference
  label: string;
  status: 'planifiée' | 'réalisée';
  beneficiaries: ActivityBeneficiary[];
  result: string;
  startDate: string;
  endDate: string;
}

export interface ActivityMultilateral {
  id: string;
  index: number; // auto-incremented reference
  label: string;
  status: 'planifiée' | 'réalisée';
  beneficiaries: ActivityBeneficiary[];
  result: string;
  startDate: string; // Period start
  endDate: string; // Period end
}

export interface ProjectBilateral {
  id: string;
  displayCode?: string;
  type: 'bilateral';
  name: string; // Mandatory project name
  acronym: string;
  description?: string;
  projectType: string; // admin selectable
  continent: string;
  country: string;
  startDate: string;
  endDate: string;
  durationString: string; // Precalculated display duration
  tunisianPartner: string;
  foreignPartner: string;
  domains: string[]; // admin multiple choice
  budgetTND?: number;
  budgetDevise?: number;
  budgetCurrencySymbol?: string; // e.g. EUR, USD, etc.
  activities: ActivityBilateral[];
  materials: Material[];
  createdAt: string;
}

export interface ProjectMultilateral {
  id: string;
  displayCode?: string;
  type: 'multilateral';
  name: string;
  acronym?: string;
  programName?: string;
  localizationType: 'national' | 'local';
  governorate?: string; // Tunisian governorate (if local)
  delegation?: string; // Tunisian delegation (if local)
  municipality?: string; // Tunisian municipality (if local)
  implementationPartner: string;
  financialPartner: string;
  budgetTND: number;
  budgetDevise?: number;
  budgetCurrencySymbol?: string; // e.g. EUR, USD, etc.
  projectManager: string;
  contactName: string;
  responsibleDepartment: string;
  email: string;
  projectType: string; // admin selectable
  targetGroups: string[]; // admin multiple choice
  startDate: string;
  endDate: string;
  durationString: string; // Precalculated display duration
  summary: string; // Mandatory resume
  objective: string; // Mandatory objectifs
  results: string[]; // List of results (result 1, result 2, result 3...)
  activities: ActivityMultilateral[];
  completionPercentage: number; // Expressed in %
  materials: Material[];
  createdAt: string;
}

export type Project = ProjectBilateral | ProjectMultilateral;

export type DashboardSectionId = 'common' | 'bilateral' | 'multilateral';

export type DashboardBlockId =
  | 'common.financial'
  | 'common.temporal'
  | 'common.activities'
  | 'common.materials'
  | 'common.beneficiaries'
  | 'bilateral.summary'
  | 'bilateral.geography'
  | 'bilateral.domains'
  | 'bilateral.partnership'
  | 'bilateral.materials'
  | 'bilateral.beneficiaries'
  | 'multilateral.summary'
  | 'multilateral.localization'
  | 'multilateral.projectTypes'
  | 'multilateral.governance'
  | 'multilateral.materials'
  | 'multilateral.beneficiaries';

export interface DashboardVisibility {
  sections: Record<DashboardSectionId, boolean>;
  blocks: Record<DashboardBlockId, boolean>;
}

export interface AdminSettings {
  bilateralTypes: string[];
  bilateralDomains: string[];
  multilateralTypes: string[];
  multilateralTargetGroups: string[];
  /** Codes ISO 4217 (3 lettres majuscules), ex. EUR, USD */
  budgetCurrencies: string[];
  dashboardVisibility: DashboardVisibility;
}

export interface User {
  id: string;
  lastName: string;       // nom
  firstName: string;      // prénom
  position: string;       // poste occupé actuellement
  profile: 'admin' | 'user'; // profil
  email: string;          // mail et login
  password: string;       // mot de passe
  active: boolean;        // compte activé ou désactivé
}

export interface Material {
  id: string;
  reference: string;
  label: string;
  quantity: number;
  price: number; // Prix unitaire
}

export type AuditActionType = 'creation' | 'modification' | 'suppression' | 'exportation';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userDisplayName: string;
  actionType: AuditActionType;
  projectId: string | null;
  projectLabel: string | null;
  description: string;
}

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profile: 'admin' | 'user';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: AuthUserSummary;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}


