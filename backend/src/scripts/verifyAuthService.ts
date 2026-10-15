import jwt from 'jsonwebtoken';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import { env } from '../config/env';
import { AuthService } from '../services/authService';
import { hashPassword } from '../utils/passwordUtils';

const TEST_EMAIL = 'auth-service-verify@example.com';
const TEST_PASSWORD = 'TestAuthStep5!';

async function ensureTestUser() {
  const passwordHash = await hashPassword(TEST_PASSWORD);

  await prisma.user.upsert({
    where: { email: TEST_EMAIL },
    create: {
      lastName: 'Verify',
      firstName: 'Auth',
      position: 'QA',
      profile: 'admin',
      email: TEST_EMAIL,
      passwordHash,
      active: true,
    },
    update: {
      passwordHash,
      active: true,
    },
  });
}

async function main() {
  await connectDatabase();
  await ensureTestUser();

  const authService = new AuthService();

  const login = await authService.login(TEST_EMAIL, TEST_PASSWORD);
  console.log('OK: login');

  const oldRefresh = login.refreshToken;
  const refreshed = await authService.refreshAccessToken(oldRefresh);
  console.log('OK: refresh avec rotation');

  const oldRefreshRejected = await authService
    .refreshAccessToken(oldRefresh)
    .then(() => false)
    .catch(() => true);
  if (!oldRefreshRejected) {
    throw new Error('L’ancien refresh token aurait dû être révoqué');
  }
  console.log('OK: ancien refresh token révoqué après rotation');

  jwt.verify(refreshed.accessToken, env.JWT_SECRET);
  jwt.verify(refreshed.refreshToken, env.JWT_REFRESH_SECRET);
  console.log('OK: nouveaux tokens JWT valides');

  await authService.logout(
    refreshed.accessToken,
    refreshed.refreshToken,
    login.user.id
  );
  console.log('OK: logout + blacklist');

  const accessBlacklisted = await authService.isTokenBlacklisted(
    refreshed.accessToken
  );
  if (!accessBlacklisted) {
    throw new Error('Access token devrait être blacklisté');
  }
  console.log('OK: access token blacklisté');

  await prisma.jwtBlacklist.deleteMany({ where: { userId: login.user.id } });
  await prisma.user.delete({ where: { email: TEST_EMAIL } });
}

main()
  .catch((error) => {
    console.error('Échec vérification AuthService:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
