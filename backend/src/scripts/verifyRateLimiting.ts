import express from 'express';
import request from 'supertest';
import {
  connectRedis,
  disconnectRedis,
  getRedisClient,
  isRateLimitMemoryFallback,
} from '../config/redis';

const TEST_IP = '203.0.113.50';

async function flushRateLimitKeys(prefix: string) {
  if (isRateLimitMemoryFallback()) {
    return;
  }
  const client = getRedisClient();
  const keys = await client.keys(`${prefix}*`);
  if (keys.length > 0) {
    await client.del(keys);
  }
}

function buildApp(limiter: express.RequestHandler, path: string) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  app.post(path, limiter, (_req, res) => {
    res.status(200).json({ ok: true });
  });
  return app;
}

async function expectLimitEnforced(
  label: string,
  limiter: express.RequestHandler,
  path: string,
  prefix: string,
  max: number
) {
  await flushRateLimitKeys(prefix);
  const app = buildApp(limiter, path);

  for (let i = 0; i < max; i += 1) {
    const res = await request(app)
      .post(path)
      .set('X-Forwarded-For', TEST_IP)
      .send({});
    if (res.status !== 200) {
      throw new Error(`${label}: requête ${i + 1} devrait passer (got ${res.status})`);
    }
  }

  const blocked = await request(app)
    .post(path)
    .set('X-Forwarded-For', TEST_IP)
    .send({});

  if (blocked.status !== 429) {
    throw new Error(
      `${label}: requête ${max + 1} devrait retourner 429 (got ${blocked.status})`
    );
  }

  console.log(`OK: ${label} bloque à la requête ${max + 1} (max ${max})`);
}

async function main() {
  await connectRedis();
  if (isRateLimitMemoryFallback()) {
    console.warn(
      'Mode MemoryStore (Redis absent) — limites actives en dev, pas distribuées.'
    );
  } else {
    console.log('Mode RedisStore (distribué)');
  }

  const rateLimiting = await import('../middleware/rateLimiting');
  rateLimiting.initRateLimiters();

  await expectLimitEnforced(
    'authLimiter',
    rateLimiting.authLimiter,
    '/auth/login',
    'rl:auth:',
    5
  );
  await expectLimitEnforced(
    'crudLimiter',
    rateLimiting.crudLimiter,
    '/projects',
    'rl:crud:',
    30
  );
  await expectLimitEnforced(
    'exportLimiter',
    rateLimiting.exportLimiter,
    '/export',
    'rl:export:',
    3
  );
  await expectLimitEnforced(
    'apiLimiter',
    rateLimiting.apiLimiter,
    '/api/data',
    'rl:api:',
    100
  );
}

main()
  .catch((error) => {
    console.error('Échec vérification rate limiting:', error);
    console.error(
      'Assurez-vous que Redis tourne (REDIS_URL dans .env, ex. redis://localhost:6379).'
    );
    process.exit(1);
  })
  .finally(async () => {
    await disconnectRedis();
  });
