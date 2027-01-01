import request from 'supertest';
import { createApp } from '../../createApp';
import { connectDatabase, disconnectDatabase, prisma } from '../../config/database';
import { connectRedis, disconnectRedis, getRedisClient, isRateLimitMemoryFallback } from '../../config/redis';
import { hashPassword } from '../../utils/passwordUtils';
import { assertTestDatabase } from '../helpers/testDatabase';

const PASSWORD = 'SecurityTest!Step15';
const ADMIN_EMAIL = 'security-admin@test.local';
const USER1_EMAIL = 'security-user1@test.local';
const USER2_EMAIL = 'security-user2@test.local';
const RATE_LIMIT_IP = '203.0.113.77';

let app: ReturnType<typeof createApp>;
let user2Id: string;
let user2ProjectId: string;

async function upsertTestUser(email: string, profile: 'admin' | 'user') {
  const passwordHash = await hashPassword(PASSWORD);
  return prisma.user.upsert({
    where: { email },
    create: {
      email,
      profile,
      lastName: profile === 'admin' ? 'Admin' : 'User',
      firstName: 'Security',
      position: 'QA',
      passwordHash,
      active: true,
    },
    update: { passwordHash, active: true, profile },
  });
}

async function login(email: string) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return res.body as {
    accessToken: string;
    refreshToken: string;
  };
}

async function flushAuthRateLimitKeys() {
  if (isRateLimitMemoryFallback()) {
    return;
  }
  const client = getRedisClient();
  const keys = await client.keys('rl:auth:*');
  if (keys.length > 0) {
    await client.del(keys);
  }
}

async function cleanupTestData() {
  assertTestDatabase(process.env.DATABASE_URL);
  const emails = [ADMIN_EMAIL, USER1_EMAIL, USER2_EMAIL];
  const users = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (ids.length === 0) return;

  await prisma.auditLog.deleteMany({ where: { userId: { in: ids } } });
  await prisma.jwtBlacklist.deleteMany({ where: { userId: { in: ids } } });
  await prisma.projectApprovalRequest.deleteMany({
    where: { OR: [{ requestedBy: { in: ids } }, { reviewedBy: { in: ids } }] },
  });
  await prisma.project.deleteMany({ where: { createdBy: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

beforeAll(async () => {
  await connectDatabase();
  await connectRedis();
  app = createApp();

  await cleanupTestData();

  const admin = await upsertTestUser(ADMIN_EMAIL, 'admin');
  const user1 = await upsertTestUser(USER1_EMAIL, 'user');
  const user2 = await upsertTestUser(USER2_EMAIL, 'user');
  void admin;
  void user1;
  user2Id = user2.id;

  const project = await prisma.project.create({
    data: {
      type: 'bilateral',
      displayCode: 'BILL-SEC-U2',
      name: 'Projet sécurité user2',
      startDate: new Date('2024-01-01T00:00:00.000Z'),
      endDate: new Date('2025-01-01T00:00:00.000Z'),
      durationString: '1 an',
      acronym: 'SEC-U2',
      projectTypeBilateral: 'Coopération',
      continent: 'Afrique',
      country: 'Tunisie',
      tunisianPartner: 'Partenaire TN',
      foreignPartner: 'Partenaire FR',
      domainsBilateral: ['Santé'],
      createdBy: user2Id,
    },
  });
  user2ProjectId = project.id;
});

afterAll(async () => {
  await cleanupTestData();
  await disconnectRedis();
  await disconnectDatabase();
});

describe('Security Tests', () => {
  describe('JWT Blacklist', () => {
    test('token blacklisté doit être rejeté', async () => {
      const tokens = await login(USER1_EMAIL);

      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .send({ refreshToken: tokens.refreshToken })
        .expect(200);

      const res = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${tokens.accessToken}`);

      expect(res.status).toBe(401);
      expect(String(res.body.error)).toMatch(/révoqué/i);
    });
  });

  describe('RBAC Authorization', () => {
    test('user ne peut pas accéder aux routes admin', async () => {
      const { accessToken } = await login(USER1_EMAIL);

      const res = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ bilateralTypes: ['test'] });

      expect(res.status).toBe(403);
      expect(String(res.body.error)).toMatch(/Admin uniquement/i);
    });

    test("la modification par un user du projet d'un autre attend la validation admin", async () => {
      const { accessToken } = await login(USER1_EMAIL);

      const res = await request(app)
        .put(`/api/projects/${user2ProjectId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ type: 'bilateral', name: 'Hacked' });

      expect(res.status).toBe(202);

      const project = await prisma.project.findUniqueOrThrow({ where: { id: user2ProjectId } });
      expect(project.name).toBe('Projet sécurité user2');

      const requests = await prisma.projectApprovalRequest.findMany({
        where: { projectId: user2ProjectId },
        include: { requester: { select: { email: true } } },
      });
      expect(requests).toHaveLength(1);
      expect(requests[0].status).toBe('PENDING');
      expect(requests[0].actionType).toBe('UPDATE');
      expect(requests[0].requester.email).toBe(USER1_EMAIL);
    });

    test('admin peut modifier n\'importe quel projet', async () => {
      const { accessToken } = await login(ADMIN_EMAIL);

      const res = await request(app)
        .put(`/api/projects/${user2ProjectId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ type: 'bilateral', name: 'Mis à jour par admin' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Mis à jour par admin');
    });
  });

  describe('Rate Limiting', () => {
    test('5 tentatives login puis blocage', async () => {
      await flushAuthRateLimitKeys();

      for (let i = 0; i < 5; i += 1) {
        const attempt = await request(app)
          .post('/api/auth/login')
          .set('X-Forwarded-For', RATE_LIMIT_IP)
          .send({ email: USER1_EMAIL, password: 'wrong-password' });
        expect([400, 401]).toContain(attempt.status);
      }

      const blocked = await request(app)
        .post('/api/auth/login')
        .set('X-Forwarded-For', RATE_LIMIT_IP)
        .send({ email: USER1_EMAIL, password: 'wrong-password' });

      expect(blocked.status).toBe(429);
      const bodyText =
        typeof blocked.text === 'string'
          ? blocked.text
          : JSON.stringify(blocked.body);
      expect(bodyText.toLowerCase()).toMatch(/tentatives|15 minutes/i);
    });
  });

  describe('CORS', () => {
    test('origin non autorisée doit être rejetée', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'https://malicious-site.com');

      expect(res.status).toBe(403);
      expect(String(res.body.error)).toMatch(/CORS policy/i);
    });
  });
});
