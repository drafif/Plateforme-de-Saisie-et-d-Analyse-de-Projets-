import { execFileSync } from 'child_process';
import path from 'path';
import { assertTestDatabase, resolveTestDatabaseUrl } from './helpers/testDatabase';

/** Crée la base de test si besoin et applique les migrations, sans jamais la réinitialiser. */
export default function globalSetup(): void {
  const url = resolveTestDatabaseUrl();
  assertTestDatabase(url);

  const backendRoot = path.resolve(__dirname, '../..');
  execFileSync(
    process.execPath,
    [path.join(backendRoot, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
    { cwd: backendRoot, env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' }
  );
}
