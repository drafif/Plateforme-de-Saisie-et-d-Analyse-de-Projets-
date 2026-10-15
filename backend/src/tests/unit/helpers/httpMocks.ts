import type { NextFunction, Request, Response } from 'express';
import type { TokenPayload } from '../../../services/authService';

export interface ResponseSpy {
  res: Response;
  status: jest.Mock;
  json: jest.Mock;
  send: jest.Mock;
}

/** Response Express minimale, chaînable, pour tester un middleware sans serveur HTTP. */
export function createResponseSpy(): ResponseSpy {
  const json = jest.fn();
  const send = jest.fn();
  const status = jest.fn();
  const res = { status, json, send } as unknown as Response;
  status.mockReturnValue(res);
  return { res, status, json, send };
}

export function createRequest(overrides: Partial<Request> = {}): Request {
  return {
    headers: {},
    params: {},
    body: {},
    ...overrides,
  } as Request;
}

export function createNextSpy(): NextFunction {
  return jest.fn() as unknown as NextFunction;
}

export function tokenPayload(overrides: Partial<TokenPayload> = {}): TokenPayload {
  return {
    userId: 'user-1',
    email: 'user@example.tn',
    profile: 'user',
    jti: 'jti-1',
    ...overrides,
  };
}
