import express from 'express';
import request from 'supertest';
import { errorHandler } from '../../middleware/errorHandler';
import auditLogsRoutes from '../../routes/auditLogs';

const findMany = jest.fn();
const count = jest.fn();
let profile = 'admin';

jest.mock('../../config/database', () => ({
  prisma: {
    auditLog: {
      findMany: (...a: unknown[]) => findMany(...a),
      count: (...a: unknown[]) => count(...a),
    },
  },
}));
jest.mock('../../middleware/auth', () => ({
  authenticateToken: (req: { user?: unknown }, _res: unknown, next: () => void) => {
    req.user = { userId: 'user-1', profile };
    next();
  },
}));

const app = express().use('/audit-logs', auditLogsRoutes).use(errorHandler);

describe('GET /audit-logs', () => {
  beforeEach(() => {
    findMany.mockResolvedValue([{ id: 'log-1' }]);
    count.mockResolvedValue(42);
  });

  test('renvoie la page demandée et le total', async () => {
    profile = 'admin';
    const res = await request(app).get('/audit-logs?page=2&pageSize=10');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: [{ id: 'log-1' }], total: 42, page: 2, pageSize: 10 });
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: {}, skip: 10, take: 10 });
  });

  test('un non-admin ne peut pas élargir sa vue par les paramètres', async () => {
    profile = 'user';
    await request(app).get('/audit-logs?userId=autre').expect(200);
    expect(findMany.mock.calls[0][0].where).toEqual({ userId: 'user-1' });
  });

  test('refuse des paramètres invalides sans interroger la base', async () => {
    await request(app).get('/audit-logs?pageSize=1000').expect(400);
    expect(findMany).not.toHaveBeenCalled();
  });
});
