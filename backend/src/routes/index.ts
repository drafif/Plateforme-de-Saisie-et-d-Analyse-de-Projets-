import type { Express } from 'express';
import { errorHandler } from '../middleware/errorHandler';
import adminSettingsRoutes from './adminSettings';
import approvalRequestRoutes from './approvalRequests';
import auditLogsRoutes from './auditLogs';
import authRoutes from './auth';
import projectRoutes from './projects';
import userRoutes from './users';

export function registerApiRoutes(app: Express): void {
  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/approval-requests', approvalRequestRoutes);
  app.use('/api/admin', adminSettingsRoutes);
  app.use('/api/admin/users', userRoutes);
  app.use('/api/audit-logs', auditLogsRoutes);
  app.use(errorHandler);
}
