import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import { ActivityService } from '../services/activityService';
import { AdminSettingsService } from '../services/adminSettingsService';
import { ListAuditLogsQuerySchema } from '../schemas/auditLogSchemas';
import { AuditService } from '../services/auditService';
import { MaterialService } from '../services/materialService';
import { ProjectService } from '../services/projectService';
import { hashPassword } from '../utils/passwordUtils';

const EMAIL = 'services-step10-verify@example.com';
const ISO_START = '2025-01-01T00:00:00.000Z';
const ISO_END = '2025-06-30T00:00:00.000Z';

async function main() {
  await connectDatabase();

  const passwordHash = await hashPassword('Step10Test!');
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    create: {
      email: EMAIL,
      firstName: 'Services',
      lastName: 'Test',
      position: 'QA',
      profile: 'admin',
      passwordHash,
      active: true,
    },
    update: { passwordHash, active: true },
  });

  const projectService = new ProjectService();
  const activityService = new ActivityService();
  const materialService = new MaterialService();
  const adminSettingsService = new AdminSettingsService();
  const auditService = new AuditService();

  const project = await projectService.createProject(
    {
      type: 'bilateral',
      name: 'Projet services étape 10',
      startDate: ISO_START,
      endDate: ISO_END,
      acronym: 'S10',
      projectType: 'Coopération',
      continent: 'Afrique',
      country: 'Tunisie',
      tunisianPartner: 'Partenaire TN',
      foreignPartner: 'Partenaire FR',
      domains: ['Education'],
    },
    user.id
  );
  console.log('OK: ProjectService.createProject');

  const activity = await activityService.createActivity(
    project.id,
    {
      label: 'Formation',
      status: 'planifiee',
      beneficiaries: [{ label: 'Enseignants', count: 20 }],
      result: '20 enseignants formés',
      startDate: ISO_START,
      endDate: ISO_END,
    },
    user.id,
    true
  );
  console.log('OK: ActivityService.createActivity (index', activity.activityIndex, ')');

  const material = await materialService.createMaterial(
    project.id,
    {
      reference: 'MAT-01',
      label: 'Ordinateur portable',
      quantity: 2,
      price: 2500,
    },
    user.id,
    true
  );
  console.log('OK: MaterialService.createMaterial');

  await adminSettingsService.updateSettings(
    {
      bilateralTypes: ['Type A', 'Type B'],
      bilateralDomains: ['Education'],
      multilateralTypes: ['Programme'],
      multilateralTargetGroups: ['Enfants'],
    },
    user.id
  );
  console.log('OK: AdminSettingsService.updateSettings');

  const listed = await projectService.getUserProjects(user.id, true);
  if (listed.length === 0) {
    throw new Error('getUserProjects devrait retourner au moins un projet');
  }
  console.log('OK: ProjectService.getUserProjects');

  await projectService.updateProject(
    project.id,
    { type: 'bilateral', name: 'Projet services étape 10 (modifié)' },
    user.id,
    true
  );
  console.log('OK: ProjectService.updateProject');

  const logs = await auditService.listAuditLogs(
    true,
    user.id,
    ListAuditLogsQuerySchema.parse({})
  );
  if (logs.total < 4) {
    throw new Error('Audit logs insuffisants après opérations CRUD');
  }
  console.log('OK: AuditService.listAuditLogs (', logs.total, 'entrées)');

  await materialService.deleteMaterial(project.id, material.id, user.id, true);
  await activityService.deleteActivity(project.id, activity.id, user.id, true);
  await projectService.deleteProject(project.id, user.id, true);
  console.log('OK: suppressions cascade + audit');

  await prisma.auditLog.deleteMany({ where: { userId: user.id } });
  await prisma.adminSettings.deleteMany({ where: { updatedBy: user.id } });
  await prisma.user.delete({ where: { id: user.id } });
}

main()
  .catch((error) => {
    console.error('Échec vérification services métier:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
