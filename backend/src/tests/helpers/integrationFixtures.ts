import type { Express } from 'express';
import request from 'supertest';
import { prisma } from '../../config/database';
import { hashPassword } from '../../utils/passwordUtils';
import { assertTestDatabase } from './testDatabase';

export const INTEGRATION_PASSWORD = 'IntegrationTest!Step16';
export const INTEGRATION_ADMIN_EMAIL = 'integration-admin@test.local';

export const ISO_START = '2025-01-01T00:00:00.000Z';
export const ISO_END = '2025-12-31T00:00:00.000Z';
export const ISO_MID = '2025-06-15T00:00:00.000Z';

export function bilateralProjectPayload(name = 'Projet intégration API') {
  return {
    type: 'bilateral' as const,
    name,
    startDate: ISO_START,
    endDate: ISO_END,
    acronym: 'INT-API',
    projectType: 'Coopération technique',
    continent: 'Afrique',
    country: 'Tunisie',
    tunisianPartner: 'Partenaire TN',
    foreignPartner: 'Partenaire FR',
    domains: ['Education'],
    budgetTND: 100000,
  };
}

export async function upsertIntegrationAdmin() {
  const passwordHash = await hashPassword(INTEGRATION_PASSWORD);
  return prisma.user.upsert({
    where: { email: INTEGRATION_ADMIN_EMAIL },
    create: {
      email: INTEGRATION_ADMIN_EMAIL,
      profile: 'admin',
      lastName: 'Integration',
      firstName: 'Admin',
      position: 'QA',
      passwordHash,
      active: true,
    },
    update: { passwordHash, active: true, profile: 'admin' },
  });
}

/** Référentiel contenant les partenaires de bilateralProjectPayload, exigés à la création d'un projet. */
export async function seedIntegrationSettings(userId: string) {
  assertTestDatabase(process.env.DATABASE_URL);
  await prisma.adminSettings.deleteMany();
  await prisma.adminSettings.create({
    data: {
      bilateralTypes: ['Coopération technique'],
      bilateralDomains: ['Education'],
      multilateralTypes: [],
      multilateralTargetGroups: [],
      tunisianPartners: ['Partenaire TN'],
      foreignPartners: ['Partenaire FR'],
      materialBeneficiaries: ['Autre'],
      updatedBy: userId,
    },
  });
}

export async function loginIntegrationAdmin(app: Express) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: INTEGRATION_ADMIN_EMAIL, password: INTEGRATION_PASSWORD });
  if (res.status !== 200) {
    throw new Error(`Login intégration échoué (${res.status})`);
  }
  return res.body as {
    accessToken: string;
    refreshToken: string;
    user: { id: string; email: string; profile: string };
  };
}

export async function cleanupIntegrationData() {
  assertTestDatabase(process.env.DATABASE_URL);
  const user = await prisma.user.findUnique({
    where: { email: INTEGRATION_ADMIN_EMAIL },
    select: { id: true },
  });
  if (!user) return;

  await prisma.auditLog.deleteMany({ where: { userId: user.id } });
  await prisma.jwtBlacklist.deleteMany({ where: { userId: user.id } });
  await prisma.projectApprovalRequest.deleteMany({
    where: { OR: [{ requestedBy: user.id }, { reviewedBy: user.id }] },
  });
  await prisma.project.deleteMany({ where: { createdBy: user.id } });
  await prisma.adminSettings.deleteMany({ where: { updatedBy: user.id } });
  await prisma.user.delete({ where: { id: user.id } });
}
