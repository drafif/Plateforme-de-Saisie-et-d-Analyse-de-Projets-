import express from 'express';
import request from 'supertest';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import { authenticateToken } from '../middleware/auth';
import {
  requireAdmin,
  requireProjectOwner,
  requireSelfOrAdmin,
} from '../middleware/authorization';
import { AuthService } from '../services/authService';
import { hashPassword } from '../utils/passwordUtils';

const ADMIN_EMAIL = 'rbac-admin-verify@example.com';
const USER_EMAIL = 'rbac-user-verify@example.com';
const PASSWORD = 'RbacStep7Test!';

async function upsertUser(
  email: string,
  profile: 'admin' | 'user'
) {
  const passwordHash = await hashPassword(PASSWORD);
  return prisma.user.upsert({
    where: { email },
    create: {
      email,
      profile,
      lastName: profile === 'admin' ? 'Admin' : 'User',
      firstName: 'Rbac',
      position: 'QA',
      passwordHash,
      active: true,
    },
    update: { passwordHash, active: true, profile },
  });
}

function buildApp() {
  const app = express();

  app.get(
    '/admin-only',
    authenticateToken,
    requireAdmin,
    (_req, res) => {
      res.json({ ok: true });
    }
  );

  app.get(
    '/projects/:id',
    authenticateToken,
    requireProjectOwner,
    (_req, res) => {
      res.json({ ok: true });
    }
  );

  app.get(
    '/users/:userId/profile',
    authenticateToken,
    requireSelfOrAdmin,
    (_req, res) => {
      res.json({ ok: true });
    }
  );

  return app;
}

async function cleanup(userIds: string[]) {
  await prisma.project.deleteMany({
    where: { createdBy: { in: userIds } },
  });
  await prisma.jwtBlacklist.deleteMany({
    where: { userId: { in: userIds } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: userIds } },
  });
}

async function main() {
  await connectDatabase();

  const admin = await upsertUser(ADMIN_EMAIL, 'admin');
  const user = await upsertUser(USER_EMAIL, 'user');
  const other = await upsertUser('rbac-other-verify@example.com', 'user');

  const project = await prisma.project.create({
    data: {
      type: 'bilateral',
      displayCode: 'BILL-RBAC-1',
      name: 'Projet RBAC test',
      acronym: 'RBAC',
      startDate: new Date('2025-01-01T00:00:00.000Z'),
      endDate: new Date('2025-12-31T00:00:00.000Z'),
      durationString: '365 jours',
      createdBy: user.id,
    },
  });

  const auth = new AuthService();
  const adminLogin = await auth.login(ADMIN_EMAIL, PASSWORD);
  const userLogin = await auth.login(USER_EMAIL, PASSWORD);
  const otherLogin = await auth.login('rbac-other-verify@example.com', PASSWORD);

  const app = buildApp();

  const userAdminRoute = await request(app)
    .get('/admin-only')
    .set('Authorization', `Bearer ${userLogin.accessToken}`);
  if (userAdminRoute.status !== 403) {
    throw new Error('User ne devrait pas accéder à admin-only');
  }
  console.log('OK: requireAdmin refuse user');

  const adminRoute = await request(app)
    .get('/admin-only')
    .set('Authorization', `Bearer ${adminLogin.accessToken}`);
  if (adminRoute.status !== 200) {
    throw new Error('Admin devrait accéder à admin-only');
  }
  console.log('OK: requireAdmin autorise admin');

  const ownerProject = await request(app)
    .get(`/projects/${project.id}`)
    .set('Authorization', `Bearer ${userLogin.accessToken}`);
  if (ownerProject.status !== 200) {
    throw new Error('Propriétaire devrait accéder au projet');
  }
  console.log('OK: requireProjectOwner autorise propriétaire');

  const otherProject = await request(app)
    .get(`/projects/${project.id}`)
    .set('Authorization', `Bearer ${otherLogin.accessToken}`);
  if (otherProject.status !== 403) {
    throw new Error('Non-propriétaire devrait être refusé');
  }
  console.log('OK: requireProjectOwner refuse non-propriétaire');

  const adminProject = await request(app)
    .get(`/projects/${project.id}`)
    .set('Authorization', `Bearer ${adminLogin.accessToken}`);
  if (adminProject.status !== 200) {
    throw new Error('Admin devrait accéder à tout projet');
  }
  console.log('OK: requireProjectOwner autorise admin');

  const missingProject = await request(app)
    .get('/projects/00000000-0000-4000-8000-000000000099')
    .set('Authorization', `Bearer ${userLogin.accessToken}`);
  if (missingProject.status !== 404) {
    throw new Error('Projet inexistant devrait retourner 404');
  }
  console.log('OK: requireProjectOwner 404 si projet absent');

  const selfProfile = await request(app)
    .get(`/users/${user.id}/profile`)
    .set('Authorization', `Bearer ${userLogin.accessToken}`);
  if (selfProfile.status !== 200) {
    throw new Error('User devrait accéder à son propre profil');
  }
  console.log('OK: requireSelfOrAdmin autorise self');

  const otherProfile = await request(app)
    .get(`/users/${admin.id}/profile`)
    .set('Authorization', `Bearer ${userLogin.accessToken}`);
  if (otherProfile.status !== 403) {
    throw new Error('User ne devrait pas accéder au profil d’un autre');
  }
  console.log('OK: requireSelfOrAdmin refuse accès tiers');

  const adminOtherProfile = await request(app)
    .get(`/users/${user.id}/profile`)
    .set('Authorization', `Bearer ${adminLogin.accessToken}`);
  if (adminOtherProfile.status !== 200) {
    throw new Error('Admin devrait accéder au profil de n’importe qui');
  }
  console.log('OK: requireSelfOrAdmin autorise admin');

  await cleanup([admin.id, user.id, other.id]);
}

main()
  .catch((error) => {
    console.error('Échec vérification RBAC:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
