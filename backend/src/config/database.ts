import { PrismaClient } from '@prisma/client';
import { env } from './env';

process.env.TZ = 'UTC';

if (env.NODE_ENV !== 'test' && new Date().getTimezoneOffset() !== 0) {
  throw new Error(
    'Timezone DOIT être UTC. Vérifier la variable TZ (attendu: UTC).'
  );
}

export const prisma = new PrismaClient({
  log:
    env.NODE_ENV === 'development'
      ? ['query', 'error', 'warn']
      : ['error'],
});

export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    console.log('✓ Database connectée (UTC timezone confirmée)');
  } catch (error) {
    console.error('✗ Erreur connexion database:', error);
    process.exit(1);
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
