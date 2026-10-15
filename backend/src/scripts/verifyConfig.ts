import { env } from '../config/env';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';

async function main() {
  console.log('Variables validées (Zod):');
  console.log(`  NODE_ENV=${env.NODE_ENV}`);
  console.log(`  PORT=${env.PORT}`);
  console.log(`  TZ=${env.TZ}`);
  console.log(`  FRONTEND_URLS=${env.FRONTEND_URLS.join(' | ')}`);

  await connectDatabase();
  await prisma.$queryRaw`SELECT 1 AS ok`;
  console.log('Connexion Prisma OK (UTC offset:', new Date().getTimezoneOffset(), ')');
}

main()
  .catch((error) => {
    console.error('Échec vérification config:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
