/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ActivityStatus = 'planifiée' | 'réalisée';

export interface ActivityBeneficiary {
  label: string;
  /** Effectif prévu ; null = inconnu (anciennes données) ou pas encore saisi. */
  planned: number | null;
  /** Effectif réel ; null tant que l'activité est planifiée. */
  actual: number | null;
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
  acronym?: string;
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

/** Identifiants KPI (bloc + clé), ex. common.financial.budgetTotal */
export type DashboardKpiId =
  | 'common.financial.budgetTotal'
  | 'common.financial.budgetMoyen'
  | 'common.financial.budgetBilateral'
  | 'common.financial.budgetMultilateral'
  | 'common.financial.chartRepartition'
  | 'common.financial.chartDevises'
  | 'common.temporal.totalProjets'
  | 'common.temporal.repartitionNombreProjetsParType'
  | 'common.temporal.chartRepartitionNombreProjets'
  | 'common.temporal.dureeMoyenne'
  | 'common.temporal.enCours'
  | 'common.temporal.echeances6Mois'
  | 'common.activities.totalActivites'
  | 'common.activities.tauxRealisation'
  | 'common.activities.moyenneParProjet'
  | 'common.materials.valeurTotale'
  | 'common.materials.nombreEquipements'
  | 'common.materials.projetsDotes'
  | 'common.materials.chartParProjet'
  | 'common.materials.chartParBailleur'
  | 'common.materials.chartParBeneficiaire'
  | 'common.beneficiaries.totalBeneficiaires'
  | 'common.beneficiaries.typesDistincts'
  | 'common.beneficiaries.projetsConcernes'
  | 'common.beneficiaries.chartParProjet'
  | 'common.beneficiaries.chartParType'
  | 'bilateral.summary.diversiteGeographique'
  | 'bilateral.summary.partenairesCombines'
  | 'bilateral.geography.chartContinents'
  | 'bilateral.geography.chartTopPays'
  | 'bilateral.domains.chartDomaines'
  | 'bilateral.partnership.chartPartenairesEtrangers'
  | 'bilateral.partnership.chartPartenairesTunisiens'
  | 'bilateral.materials.valeurTotale'
  | 'bilateral.materials.nombreEquipements'
  | 'bilateral.materials.projetsDotes'
  | 'bilateral.materials.chartParProjet'
  | 'bilateral.materials.chartParBailleur'
  | 'bilateral.materials.chartParBeneficiaire'
  | 'bilateral.beneficiaries.totalBeneficiaires'
  | 'bilateral.beneficiaries.typesDistincts'
  | 'bilateral.beneficiaries.projetsConcernes'
  | 'bilateral.beneficiaries.chartParProjet'
  | 'bilateral.beneficiaries.chartParType'
  | 'multilateral.summary.realisationMoyenne'
  | 'multilateral.summary.couvertureTerritoriale'
  | 'multilateral.summary.objectifsDocumentes'
  | 'multilateral.localization.chartNationalVsLocal'
  | 'multilateral.localization.chartGouvernorats'
  | 'multilateral.projectTypes.chartTypesProjets'
  | 'multilateral.governance.chartBailleursFinanciers'
  | 'multilateral.governance.chartTranchesRealisation'
  | 'multilateral.materials.valeurTotale'
  | 'multilateral.materials.nombreEquipements'
  | 'multilateral.materials.projetsDotes'
  | 'multilateral.materials.chartParProjet'
  | 'multilateral.materials.chartParBailleur'
  | 'multilateral.materials.chartParBeneficiaire'
  | 'multilateral.beneficiaries.totalBeneficiaires'
  | 'multilateral.beneficiaries.typesDistincts'
  | 'multilateral.beneficiaries.projetsConcernes'
  | 'multilateral.beneficiaries.chartParProjet'
  | 'multilateral.beneficiaries.chartParType';

export interface DashboardVisibility {
  sections: Record<DashboardSectionId, boolean>;
  blocks: Record<DashboardBlockId, boolean>;
  kpis: Record<DashboardKpiId, boolean>;
}

export interface AdminSettings {
  bilateralTypes: string[];
  bilateralDomains: string[];
  multilateralTypes: string[];
  multilateralTargetGroups: string[];
  /** Codes ISO 4217 (3 lettres majuscules), ex. EUR, USD */
  budgetCurrencies: string[];
  /** Référentiels partenaires bilatéraux */
  tunisianPartners: string[];
  foreignPartners: string[];
  /** Référentiels partenaires et responsables multilatéraux */
  implementationPartners: string[];
  financialPartners: string[];
  projectManagers: string[];
  contactNames: string[];
  responsibleDepartments: string[];
  /** Emails multilatéraux (normalisés en minuscules) */
  multilateralEmails: string[];
  materialBeneficiaries: string[];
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
  beneficiary: string;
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

// ─── Système de validation des opérations ───────────────────────────────────

export type ApprovalActionType = 'CREATE' | 'UPDATE' | 'DELETE';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ApprovalReviewNotes {
  globalNote: string;
  fieldNotes?: Record<string, string>;
  /** Corrections de l'admin à l'approbation, par champ. */
  adminChanges?: Record<string, { requested: unknown; final: unknown }>;
}

export interface ApprovalRequester {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface ApprovalProjectRef {
  id: string;
  displayCode: string;
  name: string;
}

export interface ProjectApprovalRequest {
  id: string;
  requestedBy: string;
  projectId: string | null;
  projectName: string;
  actionType: ApprovalActionType;
  status: ApprovalStatus;
  payload: Record<string, unknown>;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNotes: ApprovalReviewNotes | null;
  /** Date de consultation de la décision par le demandeur (null = non vue). */
  requesterSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
  requester: ApprovalRequester;
  reviewer: ApprovalRequester | null;
  project: ApprovalProjectRef | null;
}

export type SaveProjectResult =
  | { type: 'saved'; project: Project }
  | { type: 'pending'; message: string; project?: Project };

export type DeleteProjectResult =
  | { type: 'deleted' }
  | { type: 'pending'; message: string };


