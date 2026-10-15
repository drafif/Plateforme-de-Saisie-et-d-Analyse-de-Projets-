import express from 'express';
import request from 'supertest';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import { connectRedis } from '../config/redis';
import { initRateLimiters } from '../middleware/rateLimiting';
import { registerApiRoutes } from '../routes';
import { hashPassword } from '../utils/passwordUtils';

const EMAIL = 'api-routes-verify@example.com';
const PASSWORD = 'ApiRoutesStep11!';
const ISO_START = '2025-01-01T00:00:00.000Z';
const ISO_END = '2025-12-31T00:00:00.000Z';

function buildApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  initRateLimiters();
  registerApiRoutes(app);
  return app;
}

async function main() {
  await connectDatabase();
  await connectRedis();

  const passwordHash = await hashPassword(PASSWORD);
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    create: {
      email: EMAIL,
      firstName: 'API',
      lastName: 'Routes',
      position: 'QA',
      profile: 'admin',
      passwordHash,
      active: true,
    },
    update: { passwordHash, active: true, profile: 'admin' },
  });

  const app = buildApp();

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: EMAIL, password: PASSWORD });
  if (login.status !== 200 || !login.body.accessToken) {
    throw new Error('Login API échoué');
  }
  console.log('OK: POST /api/auth/login');

  const token = login.body.accessToken as string;

  const createProject = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({
      type: 'bilateral',
      name: 'Projet API routes',
      startDate: ISO_START,
      endDate: ISO_END,
      acronym: 'API',
      projectType: 'Coopération',
      continent: 'Afrique',
      country: 'Tunisie',
      tunisianPartner: 'TN',
      foreignPartner: 'FR',
      domains: ['Education'],
    });
  if (createProject.status !== 201) {
    throw new Error(`Création projet API échouée: ${createProject.status}`);
  }
  const projectId = createProject.body.id as string;
  console.log('OK: POST /api/projects');

  const activity = await request(app)
    .post(`/api/projects/${projectId}/activities`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      label: 'Atelier',
      status: 'planifiee',
      beneficiaries: [{ label: 'Participants', count: 10 }],
      result: '10 participants',
      startDate: ISO_START,
      endDate: ISO_END,
    });
  if (activity.status !== 201) {
    throw new Error('Création activité API échouée');
  }
  console.log('OK: POST /api/projects/:id/activities');

  const settings = await request(app)
    .put('/api/admin/settings')
    .set('Authorization', `Bearer ${token}`)
    .send({
      bilateralTypes: ['Type 1'],
      bilateralDomains: ['Domaine 1'],
      multilateralTypes: ['Prog'],
      multilateralTargetGroups: ['Groupe'],
    });
  if (settings.status !== 200) {
    throw new Error('PUT admin settings échoué');
  }
  console.log('OK: PUT /api/admin/settings');

  const logs = await request(app)
    .get('/api/audit-logs')
    .set('Authorization', `Bearer ${token}`);
  if (logs.status !== 200 || logs.body.total < 1) {
    throw new Error('GET audit-logs échoué');
  }
  console.log('OK: GET /api/audit-logs');

  await request(app)
    .delete(`/api/projects/${projectId}`)
    .set('Authorization', `Bearer ${token}`)
    .expect(204);
  console.log('OK: DELETE /api/projects/:id');

  await prisma.auditLog.deleteMany({ where: { userId: user.id } });
  await prisma.adminSettings.deleteMany({ where: { updatedBy: user.id } });
  await prisma.user.delete({ where: { id: user.id } });
}

main()
  .catch((error) => {
    console.error('Échec vérification routes API:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
