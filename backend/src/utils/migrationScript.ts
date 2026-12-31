import fs from 'fs';
import path from 'path';
import type {
  ActivityStatus,
  AuditActionType,
  Prisma,
  UserProfile,
} from '@prisma/client';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import {
  normalizeBeneficiaries as normalizeStoredBeneficiaries,
  toBeneficiariesJson,
} from './activityBeneficiaries';
import { computeDurationString } from './dateUtils';
import { generateNextDisplayCode } from './projectDisplayCode';
import { hashPassword } from './passwordUtils';

process.env.TZ = 'UTC';

export interface LegacyUser {
  id: string;
  lastName: string;
  firstName: string;
  position?: string;
  profile: UserProfile;
  email: string;
  password: string;
  active?: boolean;
  createdAt?: string;
}

export interface LegacyActivity {
  id: string;
  index: number;
  label: string;
  status: string;
  beneficiaries?: unknown;
  beneficiary?: string;
  result: string;
  startDate: string;
  endDate: string;
}

export interface LegacyMaterial {
  id: string;
  reference: string;
  label: string;
  quantity: number;
  price: number;
}

export interface LegacyProject {
  id: string;
  type: 'bilateral' | 'multilateral';
  name: string;
  startDate: string;
  endDate: string;
  durationString?: string;
  budgetTND?: number;
  budgetDevise?: number;
  budgetCurrencySymbol?: string;
  createdAt?: string;
  createdBy?: string;
  activities?: LegacyActivity[];
  materials?: LegacyMaterial[];
  [key: string]: unknown;
}

export interface LegacyAdminSettings {
  bilateralTypes: string[];
  bilateralDomains: string[];
  multilateralTypes: string[];
  multilateralTargetGroups: string[];
}

export interface LegacyAuditLog {
  id: string;
  timestamp?: string;
  userId: string;
  userDisplayName: string;
  actionType: AuditActionType;
  projectId: string | null;
  projectLabel: string | null;
  description: string;
}

export interface LocalStorageData {
  users: LegacyUser[];
  projects: LegacyProject[];
  adminSettings: LegacyAdminSettings | null;
  auditLogs: LegacyAuditLog[];
  meta?: {
    defaultCreatedByUserId?: string;
  };
}

export function parseDate(dateStr: string): Date {
  if (dateStr.includes('T')) {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) {
      throw new Error(`Date ISO invalide: ${dateStr}`);
    }
    return date;
  }

  const date = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Date invalide: ${dateStr}`);
  }
  return date;
}

function isBcryptHash(value: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

async function resolvePasswordHash(plainOrHash: string): Promise<string> {
  if (isBcryptHash(plainOrHash)) {
    return plainOrHash;
  }
  return hashPassword(plainOrHash);
}

function mapActivityStatus(status: string): ActivityStatus {
  const normalized = status
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

  if (normalized === 'realisee') {
    return 'realisee';
  }
  return 'planifiee';
}

function normalizeBeneficiaries(activity: LegacyActivity): Prisma.InputJsonValue {
  if (Array.isArray(activity.beneficiaries) && activity.beneficiaries.length > 0) {
    return toBeneficiariesJson(
      normalizeStoredBeneficiaries(activity.beneficiaries, mapActivityStatus(activity.status))
    );
  }
  if (activity.beneficiary?.trim()) {
    return [{ label: activity.beneficiary.trim(), count: 1 }];
  }
  return [{ label: 'Non spécifié', count: 1 }];
}

function resolveCreatedBy(
  project: LegacyProject,
  data: LocalStorageData,
  userIdMapping: Map<string, string>
): string {
  if (project.createdBy) {
    return userIdMapping.get(project.createdBy) ?? project.createdBy;
  }
  if (data.meta?.defaultCreatedByUserId) {
    return (
      userIdMapping.get(data.meta.defaultCreatedByUserId) ??
      data.meta.defaultCreatedByUserId
    );
  }
  const admin = data.users.find((u) => u.profile === 'admin');
  if (admin) {
    return userIdMapping.get(admin.id) ?? admin.id;
  }
  const first = data.users[0];
  if (!first) {
    throw new Error('Aucun utilisateur disponible pour createdBy');
  }
  return userIdMapping.get(first.id) ?? first.id;
}

export interface MigrationValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    users: number;
    projects: number;
    activities: number;
    materials: number;
    auditLogs: number;
    hasAdminSettings: boolean;
  };
}

export function validateMigrationExport(data: LocalStorageData): MigrationValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const userIds = new Set(data.users.map((u) => u.id));
  const emails = new Set<string>();

  if (data.users.length === 0) {
    errors.push('Aucun utilisateur dans l’export.');
  }

  for (const user of data.users) {
    if (!user.id?.trim()) errors.push('Utilisateur sans identifiant.');
    if (!user.email?.trim()) errors.push(`Utilisateur ${user.id} sans e-mail.`);
    if (!user.password?.trim()) errors.push(`Utilisateur ${user.email} sans mot de passe.`);
    const emailKey = user.email?.trim().toLowerCase();
    if (emailKey) {
      if (emails.has(emailKey)) {
        errors.push(`E-mail dupliqué : ${emailKey}`);
      }
      emails.add(emailKey);
    }
  }

  let activities = 0;
  let materials = 0;

  for (const project of data.projects) {
    if (!project.id?.trim()) errors.push('Projet sans identifiant.');
    if (!project.name?.trim()) errors.push(`Projet ${project.id} sans nom.`);
    if (!project.startDate || !project.endDate) {
      errors.push(`Projet ${project.id} : dates début/fin obligatoires.`);
    }
    if (
      !project.createdBy &&
      !data.meta?.defaultCreatedByUserId &&
      data.users.length > 0
    ) {
      warnings.push(
        `Projet ${project.id} sans createdBy — le premier admin/utilisateur sera utilisé.`
      );
    }
    if (project.createdBy && !userIds.has(project.createdBy)) {
      warnings.push(
        `Projet ${project.id} : createdBy=${project.createdBy} absent de users (fallback meta/admin).`
      );
    }
    activities += project.activities?.length ?? 0;
    materials += project.materials?.length ?? 0;
  }

  for (const log of data.auditLogs) {
    if (log.userId && !userIds.has(log.userId)) {
      warnings.push(`Audit ${log.id} : userId ${log.userId} absent de users (remapping auto).`);
    }
  }

  if (!data.adminSettings) {
    warnings.push('Aucun adminSettings — les valeurs par défaut seront créées côté app.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      users: data.users.length,
      projects: data.projects.length,
      activities,
      materials,
      auditLogs: data.auditLogs.length,
      hasAdminSettings: Boolean(data.adminSettings),
    },
  };
}

export function loadMigrationExportFromFile(filePath: string): LocalStorageData {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Fichier introuvable: ${filePath}`);
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as unknown;
  return normalizeLocalStoragePayload(raw);
}

export async function assertMigrationCountsMatchExport(
  expected: MigrationValidationReport['stats']
): Promise<void> {
  const [users, projects, activities, materials, auditLogs] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.activity.count(),
    prisma.material.count(),
    prisma.auditLog.count(),
  ]);

  const mismatches: string[] = [];
  if (users !== expected.users) mismatches.push(`users: attendu ${expected.users}, obtenu ${users}`);
  if (projects !== expected.projects) {
    mismatches.push(`projects: attendu ${expected.projects}, obtenu ${projects}`);
  }
  if (activities !== expected.activities) {
    mismatches.push(`activities: attendu ${expected.activities}, obtenu ${activities}`);
  }
  if (materials !== expected.materials) {
    mismatches.push(`materials: attendu ${expected.materials}, obtenu ${materials}`);
  }
  if (auditLogs !== expected.auditLogs) {
    mismatches.push(`auditLogs: attendu ${expected.auditLogs}, obtenu ${auditLogs}`);
  }

  if (mismatches.length > 0) {
    throw new Error(`Contrôle post-migration échoué — ${mismatches.join(' | ')}`);
  }
}

export function normalizeLocalStoragePayload(raw: unknown): LocalStorageData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Export JSON invalide');
  }

  const payload = raw as Record<string, unknown>;

  const users = (payload.users ??
    payload.p_users_list) as LegacyUser[] | undefined;
  const projects = (payload.projects ??
    payload.p_projets_list) as LegacyProject[] | undefined;
  const adminSettings = (payload.adminSettings ??
    payload.p_admin_settings) as LegacyAdminSettings | undefined;
  const auditLogs = (payload.auditLogs ??
    payload.p_audit_logs) as LegacyAuditLog[] | undefined;
  const meta = payload.meta as LocalStorageData['meta'] | undefined;

  if (!Array.isArray(users) || !Array.isArray(projects)) {
    throw new Error(
      'Export incomplet : users et projects requis (ou clés p_users_list / p_projets_list)'
    );
  }

  return {
    users,
    projects,
    adminSettings: adminSettings ?? null,
    auditLogs: Array.isArray(auditLogs) ? auditLogs : [],
    meta,
  };
}

export async function clearDatabaseForMigration(): Promise<void> {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.jwtBlacklist.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.material.deleteMany(),
    prisma.project.deleteMany(),
    prisma.adminSettings.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export async function migrateFromLocalStorage(data: LocalStorageData) {
  console.log('🚀 Début de la migration...');

  return prisma.$transaction(async (tx) => {
    console.log('📝 Migration des utilisateurs...');
    const userIdMapping = new Map<string, string>();

    for (const oldUser of data.users) {
      const passwordHash = await resolvePasswordHash(oldUser.password);

      const user = await tx.user.create({
        data: {
          id: oldUser.id,
          lastName: oldUser.lastName,
          firstName: oldUser.firstName,
          position: oldUser.position || 'Non spécifié',
          profile: oldUser.profile,
          email: oldUser.email,
          passwordHash,
          active: oldUser.active !== false,
          createdAt: oldUser.createdAt ? parseDate(oldUser.createdAt) : undefined,
        },
      });

      userIdMapping.set(oldUser.id, user.id);
      console.log(`  ✓ User: ${user.email}`);
    }

    console.log('⚙️ Migration AdminSettings...');
    if (data.adminSettings) {
      const updatedBy =
        userIdMapping.values().next().value ??
        data.meta?.defaultCreatedByUserId ??
        'system';

      await tx.adminSettings.create({
        data: {
          bilateralTypes: data.adminSettings.bilateralTypes ?? [],
          bilateralDomains: data.adminSettings.bilateralDomains ?? [],
          multilateralTypes: data.adminSettings.multilateralTypes ?? [],
          multilateralTargetGroups:
            data.adminSettings.multilateralTargetGroups ?? [],
          updatedBy,
        },
      });
      console.log('  ✓ AdminSettings créés');
    }

    console.log('📊 Migration des projets...');
    const projectIdMapping = new Map<string, string>();

    for (const oldProject of data.projects) {
      const startDate = parseDate(oldProject.startDate);
      const endDate = parseDate(oldProject.endDate);
      const durationString =
        oldProject.durationString ??
        computeDurationString(startDate, endDate);

      const createdBy = resolveCreatedBy(oldProject, data, userIdMapping);

      const displayCode = await generateNextDisplayCode(oldProject.type, tx);
      let projectData: Prisma.ProjectUncheckedCreateInput;

      if (oldProject.type === 'bilateral') {
        projectData = {
          id: oldProject.id,
          displayCode,
          type: oldProject.type,
          name: oldProject.name,
          startDate,
          endDate,
          durationString,
          budgetTND: oldProject.budgetTND,
          budgetDevise: oldProject.budgetDevise,
          budgetCurrencySymbol: oldProject.budgetCurrencySymbol,
          createdBy,
          createdAt: oldProject.createdAt
            ? parseDate(oldProject.createdAt)
            : undefined,
          acronym: oldProject.acronym as string | undefined,
          description: oldProject.description as string | undefined,
          projectTypeBilateral: oldProject.projectType as string | undefined,
          continent: oldProject.continent as string | undefined,
          country: oldProject.country as string | undefined,
          tunisianPartner: oldProject.tunisianPartner as string | undefined,
          foreignPartner: oldProject.foreignPartner as string | undefined,
          domainsBilateral: (oldProject.domains as string[] | undefined) ?? [],
        };
      } else {
        projectData = {
          id: oldProject.id,
          displayCode,
          type: oldProject.type,
          name: oldProject.name,
          startDate,
          endDate,
          durationString,
          budgetTND: oldProject.budgetTND,
          budgetDevise: oldProject.budgetDevise,
          budgetCurrencySymbol: oldProject.budgetCurrencySymbol,
          createdBy,
          createdAt: oldProject.createdAt
            ? parseDate(oldProject.createdAt)
            : undefined,
          acronymMultilateral: oldProject.acronym as string | undefined,
          programName: oldProject.programName as string | undefined,
          localizationType: oldProject.localizationType as
            | 'national'
            | 'local'
            | undefined,
          governorate: oldProject.governorate as string | undefined,
          delegation: oldProject.delegation as string | undefined,
          municipality: oldProject.municipality as string | undefined,
          implementationPartner: oldProject.implementationPartner as
            | string
            | undefined,
          financialPartner: oldProject.financialPartner as string | undefined,
          projectManager: oldProject.projectManager as string | undefined,
          contactName: oldProject.contactName as string | undefined,
          responsibleDepartment: oldProject.responsibleDepartment as
            | string
            | undefined,
          emailMultilateral: oldProject.email as string | undefined,
          projectTypeMultilateral: oldProject.projectType as string | undefined,
          targetGroups: (oldProject.targetGroups as string[] | undefined) ?? [],
          summary: oldProject.summary as string | undefined,
          objective: oldProject.objective as string | undefined,
          results: (oldProject.results as string[] | undefined) ?? [],
          completionPercentage:
            (oldProject.completionPercentage as number | undefined) ?? 0,
        };
      }

      const project = await tx.project.create({
        data: projectData,
      });
      projectIdMapping.set(oldProject.id, project.id);
      console.log(`  ✓ Projet: ${project.name} (${project.type})`);

      if (oldProject.activities?.length) {
        for (const oldActivity of oldProject.activities) {
          await tx.activity.create({
            data: {
              id: oldActivity.id,
              projectId: project.id,
              activityIndex: oldActivity.index,
              label: oldActivity.label,
              status: mapActivityStatus(oldActivity.status),
              beneficiaries: normalizeBeneficiaries(oldActivity),
              result: oldActivity.result,
              startDate: parseDate(oldActivity.startDate),
              endDate: parseDate(oldActivity.endDate),
            },
          });
        }
        console.log(`    ✓ ${oldProject.activities.length} activités`);
      }

      if (oldProject.materials?.length) {
        for (const oldMaterial of oldProject.materials) {
          await tx.material.create({
            data: {
              id: oldMaterial.id,
              projectId: project.id,
              reference: oldMaterial.reference,
              label: oldMaterial.label,
              quantity: oldMaterial.quantity,
              price: oldMaterial.price,
              beneficiary: (oldMaterial as { beneficiary?: string }).beneficiary ?? 'Autre',
            },
          });
        }
        console.log(`    ✓ ${oldProject.materials.length} matériaux`);
      }
    }

    console.log('📋 Migration des audit logs...');
    for (const oldLog of data.auditLogs) {
      const userId =
        userIdMapping.get(oldLog.userId) ??
        userIdMapping.values().next().value;
      if (!userId) {
        throw new Error(`Audit log sans userId valide: ${oldLog.id}`);
      }

      const projectId = oldLog.projectId
        ? projectIdMapping.get(oldLog.projectId) ?? null
        : null;

      await tx.auditLog.create({
        data: {
          id: oldLog.id,
          timestamp: oldLog.timestamp
            ? parseDate(oldLog.timestamp)
            : undefined,
          userId,
          userDisplayName: oldLog.userDisplayName,
          actionType: oldLog.actionType,
          projectId,
          projectLabel: oldLog.projectLabel,
          description: oldLog.description,
        },
      });
    }
    console.log(`  ✓ ${data.auditLogs.length} audit logs`);

    console.log('✅ Migration terminée avec succès!');
  });
}

export async function runMigration(options?: { fresh?: boolean; filePath?: string }) {
  const dataPath =
    options?.filePath ??
    process.env.MIGRATION_DATA_PATH ??
    path.join(process.cwd(), 'data', 'localStorage-export.json');

  if (!fs.existsSync(dataPath)) {
    throw new Error(
      `Fichier introuvable: ${dataPath}. Copiez votre export vers backend/data/localStorage-export.json`
    );
  }

  await connectDatabase();

  try {
    const raw = JSON.parse(fs.readFileSync(dataPath, 'utf-8')) as unknown;
    const data = normalizeLocalStoragePayload(raw);

    if (options?.fresh) {
      console.log('🧹 Nettoyage de la base (mode --fresh)...');
      await clearDatabaseForMigration();
    }

    await migrateFromLocalStorage(data);
    console.log('🎉 Migration complétée!');
  } finally {
    await disconnectDatabase();
  }
}

async function main() {
  const fresh = process.argv.includes('--fresh');
  const fileArg = process.argv.find((arg) => arg.startsWith('--file='));
  const filePath = fileArg?.slice('--file='.length);

  try {
    await runMigration({ fresh, filePath });
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur migration:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  void main();
}
