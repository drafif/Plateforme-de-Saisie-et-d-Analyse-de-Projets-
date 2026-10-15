import { createClient, type RedisClientType } from 'redis';
import { env } from './env';

let redisClient: RedisClientType | undefined;
let memoryFallbackActive = false;

export function isRedisConnected(): boolean {
  return Boolean(redisClient?.isOpen);
}

export function isRateLimitMemoryFallback(): boolean {
  return memoryFallbackActive;
}

async function connectClient(): Promise<void> {
  redisClient = createClient({
    url: env.REDIS_URL,
    socket: {
      connectTimeout: 5_000,
      reconnectStrategy: false,
    },
  });

  redisClient.on('error', (err) => {
    console.error('Redis Client Error', err);
  });

  await redisClient.connect();
  console.log('✓ Redis connecté');
}

export async function connectRedis(): Promise<void> {
  if (redisClient?.isOpen) {
    return;
  }

  if (env.NODE_ENV === 'test') {
    memoryFallbackActive = true;
    return;
  }

  try {
    await connectClient();
    memoryFallbackActive = false;
  } catch (error) {
    if (env.NODE_ENV === 'production' && env.REDIS_OPTIONAL) {
      throw new Error('REDIS_OPTIONAL=true est interdit en production.');
    }

    if (env.REDIS_OPTIONAL && env.NODE_ENV === 'development') {
      memoryFallbackActive = true;
      console.warn(
        '⚠ Redis indisponible — rate limiting MemoryStore (dev, REDIS_OPTIONAL=true)'
      );
      return;
    }

    throw new Error(
      `Connexion Redis impossible (${env.REDIS_URL}). Démarrez Redis ou activez REDIS_OPTIONAL=true en dev.`,
      { cause: error }
    );
  }
}

export function getRedisClient(): RedisClientType {
  if (!redisClient?.isOpen) {
    throw new Error('Redis non connecté. Appeler connectRedis() au démarrage.');
  }
  return redisClient;
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
  redisClient = undefined;
  memoryFallbackActive = false;
}
