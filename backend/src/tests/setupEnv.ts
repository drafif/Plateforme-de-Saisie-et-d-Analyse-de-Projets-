import path from 'path';
import dotenv from 'dotenv';

process.env.NODE_ENV = 'test';
process.env.TZ = 'UTC';
process.env.REDIS_OPTIONAL = 'true';

/** Charge backend/.env avant les valeurs de repli : les tests d'intégration ont besoin du vrai DATABASE_URL. */
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/** Repli pour que les tests unitaires (sans base ni Redis) tournent même sans .env. */
process.env.DATABASE_URL ??= 'mysql://root:@localhost:3306/plateforme_projets';
process.env.JWT_SECRET ??= 'unit_test_jwt_secret_0123456789abcdef0123456789';
process.env.JWT_REFRESH_SECRET ??= 'unit_test_jwt_refresh_secret_0123456789abcdef01';
process.env.FRONTEND_URLS ??= 'http://localhost:3000,http://localhost:5173';
