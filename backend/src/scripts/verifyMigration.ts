import fs from 'fs';
import os from 'os';
import path from 'path';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import {
  clearDatabaseForMigration,
  migrateFromLocalStorage,
  normalizeLocalStoragePayload,
} from '../utils/migrationScript';

const ISO_START = '2025-01-01T00:00:00.000Z';
const ISO_END = '2025-12-31T00:00:00.000Z';

const sampleExport = {
  users: [
    {
      id: 'usr-migrate-test',
      lastName: 'Migrate',
      firstName: 'Test',
      position: 'QA',
      profile: 'admin',
      email: 'migrate-test@example.com',
      password: 'TestMigrate12!',
      active: true,
    },
  ],
  projects: [
    {
      id: 'proj-migrate-test',
      type: 'bilateral',
      name: 'Projet migration test',
      startDate: ISO_START,
      endDate: ISO_END,
      acronym: 'MIG',
      projectType: 'Coopération',
      continent: 'Afrique',
      country: 'Tunisie',
      tunisianPartner: 'TN',
      foreignPartner: 'FR',
      domains: ['Education'],
      activities: [
        {
          id: 'act-migrate-1',
          index: 1,
          label: 'Atelier',
          status: 'planifiée',
          beneficiaries: [{ label: 'Jeunes', count: 10 }],
          result: '10 jeunes formés',
          startDate: ISO_START,
          endDate: ISO_END,
        },
      ],
      materials: [
        {
          id: 'mat-migrate-1',
          reference: 'REF-1',
          label: 'PC',
          quantity: 2,
          price: 1000,
        },
      ],
      createdAt: ISO_START,
    },
  ],
  adminSettings: {
    bilateralTypes: ['Type A'],
    bilateralDomains: ['Domaine A'],
    multilateralTypes: ['Programme'],
    multilateralTargetGroups: ['Jeunes'],
  },
  auditLogs: [
    {
      id: 'audit-migrate-1',
      timestamp: ISO_START,
      userId: 'usr-migrate-test',
      userDisplayName: 'Test Migrate',
      actionType: 'creation',
      projectId: 'proj-migrate-test',
      projectLabel: 'MIG',
      description: 'Création test migration',
    },
  ],
  meta: {
    defaultCreatedByUserId: 'usr-migrate-test',
  },
};

async function main() {
  await connectDatabase();
  await clearDatabaseForMigration();

  const data = normalizeLocalStoragePayload(sampleExport);
  await migrateFromLocalStorage(data);

  const [users, projects, activities, materials, settings, logs] =
    await Promise.all([
      prisma.user.count(),
      prisma.project.count(),
      prisma.activity.count(),
      prisma.material.count(),
      prisma.adminSettings.count(),
      prisma.auditLog.count(),
    ]);

  if (users !== 1 || projects !== 1 || activities !== 1 || materials !== 1) {
    throw new Error('Comptages migration incorrects');
  }
  if (settings !== 1 || logs !== 1) {
    throw new Error('AdminSettings ou audit logs manquants');
  }

  const user = await prisma.user.findUnique({
    where: { id: 'usr-migrate-test' },
  });
  if (!user?.passwordHash.startsWith('$2')) {
    throw new Error('Mot de passe utilisateur non hashé');
  }

  console.log('OK: migration sample (users, projects, activities, materials, settings, audit)');

  const tmpFile = path.join(os.tmpdir(), 'localStorage-export-verify.json');
  fs.writeFileSync(tmpFile, JSON.stringify(sampleExport));

  await clearDatabaseForMigration();
  console.log('OK: normalizeLocalStoragePayload clés brutes');
  const fromKeys = normalizeLocalStoragePayload({
    p_users_list: sampleExport.users,
    p_projets_list: sampleExport.projects,
    p_admin_settings: sampleExport.adminSettings,
    p_audit_logs: sampleExport.auditLogs,
    meta: sampleExport.meta,
  });
  if (fromKeys.users.length !== 1) {
    throw new Error('Normalisation clés localStorage échouée');
  }

  fs.unlinkSync(tmpFile);
  await clearDatabaseForMigration();
}

main()
  .catch((error) => {
    console.error('Échec vérification migration:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
