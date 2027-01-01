import { resolveTestDatabaseUrl } from './helpers/testDatabase';

process.env.NODE_ENV = 'test';
process.env.TZ = 'UTC';
process.env.REDIS_OPTIONAL = 'true';

/** Charge backend/.env avant les valeurs de repli, puis vise la base de test, jamais celle de dev. */
process.env.DATABASE_URL = resolveTestDatabaseUrl();

/** Repli pour que les tests unitaires (sans base ni Redis) tournent même sans .env. */
process.env.JWT_SECRET ??= 'unit_test_jwt_secret_0123456789abcdef0123456789';
process.env.JWT_REFRESH_SECRET ??= 'unit_test_jwt_refresh_secret_0123456789abcdef01';
process.env.FRONTEND_URLS ??= 'http://localhost:3000,http://localhost:5173';
