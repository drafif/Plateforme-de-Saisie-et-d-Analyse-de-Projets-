import { connectDatabase, disconnectDatabase, prisma } from '../config/database';

async function main() {
  await connectDatabase();
  const tables = await prisma.$queryRaw<
    { TABLE_NAME: string }[]
  >`SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`;

  console.log('Connexion MySQL OK');
  console.log(`Tables (${tables.length}):`, tables.map((t) => t.TABLE_NAME).join(', '));
}

main()
  .catch((error) => {
    console.error('Échec connexion / schéma:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
