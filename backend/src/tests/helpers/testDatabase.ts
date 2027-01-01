import path from 'path';
import dotenv from 'dotenv';

const TEST_SUFFIX = '_test';
const DEFAULT_DATABASE_URL = 'mysql://root:@localhost:3306/plateforme_projets';

function databaseName(url: string): string {
  return decodeURIComponent(new URL(url).pathname.slice(1));
}

/** URL de la base de test : TEST_DATABASE_URL, sinon la base de DATABASE_URL suffixée par `_test`. */
export function resolveTestDatabaseUrl(): string {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;

  const url = new URL(process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL);
  if (!databaseName(url.href).endsWith(TEST_SUFFIX)) url.pathname += TEST_SUFFIX;
  return url.href;
}

/** Les tests d'intégration écrivent et suppriment : refuser toute base qui n'est pas dédiée aux tests. */
export function assertTestDatabase(url: string | undefined): void {
  const name = url ? databaseName(url) : '';
  if (!name.endsWith(TEST_SUFFIX)) {
    throw new Error(
      `Tests d'intégration refusés : la base "${name}" doit avoir un nom finissant par "${TEST_SUFFIX}".`
    );
  }
}
