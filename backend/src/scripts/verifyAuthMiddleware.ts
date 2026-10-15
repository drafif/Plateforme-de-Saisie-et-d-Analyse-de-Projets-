import express from 'express';
import request from 'supertest';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import { authenticateToken } from '../middleware/auth';
import { AuthService } from '../services/authService';
import { hashPassword } from '../utils/passwordUtils';

const TEST_EMAIL = 'auth-middleware-verify@example.com';
const TEST_PASSWORD = 'TestAuthStep6!';

async function ensureTestUser(active: boolean) {
  const passwordHash = await hashPassword(TEST_PASSWORD);

  return prisma.user.upsert({
    where: { email: TEST_EMAIL },
    create: {
      lastName: 'Middleware',
      firstName: 'Auth',
      position: 'QA',
      profile: 'user',
      email: TEST_EMAIL,
      passwordHash,
      active,
    },
    update: {
      passwordHash,
      active,
    },
  });
}

function buildTestApp() {
  const app = express();
  app.get('/protected', authenticateToken, (req, res) => {
    res.json({ userId: req.user?.userId, profile: req.user?.profile });
  });
  return app;
}

async function main() {
  await connectDatabase();
  await ensureTestUser(true);

  const authService = new AuthService();
  const app = buildTestApp();

  const missing = await request(app).get('/protected');
  if (missing.status !== 401 || missing.body.error !== 'Token manquant') {
    throw new Error('Réponse inattendue sans token');
  }
  console.log('OK: 401 sans token');

  const invalid = await request(app)
    .get('/protected')
    .set('Authorization', 'Bearer invalid.token.value');
  if (invalid.status !== 401 || invalid.body.error !== 'Token invalide') {
    throw new Error('Réponse inattendue token invalide');
  }
  console.log('OK: 401 token invalide');

  const login = await authService.login(TEST_EMAIL, TEST_PASSWORD);
  const ok = await request(app)
    .get('/protected')
    .set('Authorization', `Bearer ${login.accessToken}`);
  if (ok.status !== 200 || ok.body.userId !== login.user.id) {
    throw new Error('Accès protégé refusé avec token valide');
  }
  console.log('OK: accès autorisé avec token valide');

  await authService.logout(
    login.accessToken,
    login.refreshToken,
    login.user.id
  );

  const revoked = await request(app)
    .get('/protected')
    .set('Authorization', `Bearer ${login.accessToken}`);
  if (revoked.status !== 401 || revoked.body.error !== 'Token révoqué') {
    throw new Error('Token blacklisté devrait être rejeté');
  }
  console.log('OK: 401 token révoqué');

  const login2 = await authService.login(TEST_EMAIL, TEST_PASSWORD);
  await prisma.user.update({
    where: { id: login2.user.id },
    data: { active: false },
  });

  const inactive = await request(app)
    .get('/protected')
    .set('Authorization', `Bearer ${login2.accessToken}`);
  if (inactive.status !== 401 || inactive.body.error !== 'Utilisateur inactif') {
    throw new Error('Utilisateur inactif devrait être rejeté');
  }
  console.log('OK: 401 utilisateur inactif');

  await prisma.jwtBlacklist.deleteMany({ where: { userId: login2.user.id } });
  await prisma.user.delete({ where: { email: TEST_EMAIL } });
}

main()
  .catch((error) => {
    console.error('Échec vérification middleware auth:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
