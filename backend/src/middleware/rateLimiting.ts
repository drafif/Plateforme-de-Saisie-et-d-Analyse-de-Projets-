import type { RequestHandler } from 'express';
import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import {
  getRedisClient,
  isRateLimitMemoryFallback,
  isRedisConnected,
} from '../config/redis';

function createStore(prefix: string) {
  if (isRateLimitMemoryFallback() || !isRedisConnected()) {
    return undefined;
  }

  return new RedisStore({
    prefix,
    sendCommand: (...args: string[]) => getRedisClient().sendCommand(args),
  });
}

let initialized = false;

export let authLimiter: RateLimitRequestHandler;
export let crudLimiter: RateLimitRequestHandler;
export let exportLimiter: RateLimitRequestHandler;
export let apiLimiter: RateLimitRequestHandler;

export function initRateLimiters(): void {
  if (initialized) {
    return;
  }
  initialized = true;

  authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message:
      'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
    standardHeaders: true,
    legacyHeaders: false,
    store: createStore('rl:auth:'),
  });

  crudLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: 'Trop de créations/modifications. Ralentissez.',
    standardHeaders: true,
    legacyHeaders: false,
    store: createStore('rl:crud:'),
  });

  exportLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 3,
    message: "Limite d'exports atteinte. Réessayez dans 5 minutes.",
    standardHeaders: true,
    legacyHeaders: false,
    store: createStore('rl:export:'),
  });

  apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    message: 'Trop de requêtes. Ralentissez.',
    standardHeaders: true,
    legacyHeaders: false,
    store: createStore('rl:api:'),
  });
}

function lazyLimiter(
  getLimiter: () => RateLimitRequestHandler | undefined
): RequestHandler {
  return (req, res, next) => {
    const limiter = getLimiter();
    if (!limiter) {
      next(new Error('Rate limiters non initialisés'));
      return;
    }
    limiter(req, res, next);
  };
}

export const withAuthLimiter = lazyLimiter(() => authLimiter);
export const withCrudLimiter = lazyLimiter(() => crudLimiter);
export const withExportLimiter = lazyLimiter(() => exportLimiter);
export const withApiLimiter = lazyLimiter(() => apiLimiter);
