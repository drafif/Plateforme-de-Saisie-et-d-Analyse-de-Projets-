/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AdminSettings, AuditLogEntry, Project, User } from '../types';
import { apiClient } from './apiClient';
import {
  type ApiActivity,
  type ApiAuditLog,
  type ApiMaterial,
  type ApiProject,
  type ApiUser,
  activityMatchesApiPayload,
  activityToApiPayload,
  isPersistedEntityId,
  materialMatchesApiPayload,
  mapAdminSettings,
  mapApiAuditLog,
  mapApiProject,
  mapApiUser,
  materialToApiPayload,
  projectToApiPayload,
} from './apiMappers';

async function syncActivities(projectId: string, project: Project): Promise<void> {
  const list = await apiClient.get<{ data: ApiActivity[] }>(
    `/projects/${projectId}/activities`
  );
  const serverActivities = list.data ?? [];
  const kept = new Set<string>();

  for (const activity of project.activities) {
    const payload = activityToApiPayload(activity);
    if (isPersistedEntityId(activity.id)) {
      const exists = serverActivities.some((a) => a.id === activity.id);
      if (exists) {
        const serverAct = serverActivities.find((a) => a.id === activity.id);
        if (serverAct && activityMatchesApiPayload(serverAct, payload)) {
          kept.add(activity.id);
          continue;
        }
        await apiClient.put(`/projects/${projectId}/activities/${activity.id}`, payload);
        kept.add(activity.id);
        continue;
      }
    }
    const created = await apiClient.post<ApiActivity>(
      `/projects/${projectId}/activities`,
      payload
    );
    kept.add(created.id);
  }

  for (const serverAct of serverActivities) {
    if (!kept.has(serverAct.id)) {
      await apiClient.delete(`/projects/${projectId}/activities/${serverAct.id}`);
    }
  }
}

async function syncMaterials(projectId: string, project: Project): Promise<void> {
  const list = await apiClient.get<{ data: ApiMaterial[] }>(
    `/projects/${projectId}/materials`
  );
  const serverMaterials = list.data ?? [];
  const kept = new Set<string>();

  for (const material of project.materials ?? []) {
    const payload = materialToApiPayload(material);
    if (isPersistedEntityId(material.id)) {
      const exists = serverMaterials.some((m) => m.id === material.id);
      if (exists) {
        const serverMat = serverMaterials.find((m) => m.id === material.id);
        if (serverMat && materialMatchesApiPayload(serverMat, payload)) {
          kept.add(material.id);
          continue;
        }
        await apiClient.put(`/projects/${projectId}/materials/${material.id}`, payload);
        kept.add(material.id);
        continue;
      }
    }
    const created = await apiClient.post<ApiMaterial>(
      `/projects/${projectId}/materials`,
      payload
    );
    kept.add(created.id);
  }

  for (const serverMat of serverMaterials) {
    if (!kept.has(serverMat.id)) {
      await apiClient.delete(`/projects/${projectId}/materials/${serverMat.id}`);
    }
  }
}

export const platformApi = {
  async fetchCurrentUser(): Promise<User> {
    const res = await apiClient.get<{ user: ApiUser }>('/me');
    return mapApiUser(res.user);
  },

  async fetchProjects(): Promise<Project[]> {
    const res = await apiClient.get<{ data: ApiProject[]; total: number }>('/projects');
    return (res.data ?? []).map(mapApiProject);
  },

  async fetchProject(projectId: string): Promise<Project> {
    const raw = await apiClient.get<ApiProject>(`/projects/${projectId}`);
    return mapApiProject(raw);
  },

  async saveProject(project: Project, isEdit: boolean): Promise<Project> {
    const payload = projectToApiPayload(project);
    let projectId: string;

    if (isEdit) {
      const updated = await apiClient.put<ApiProject>(`/projects/${project.id}`, payload);
      projectId = updated.id;
    } else {
      const created = await apiClient.post<ApiProject>('/projects', payload);
      projectId = created.id;
    }

    await syncActivities(projectId, project);
    await syncMaterials(projectId, project);
    return this.fetchProject(projectId);
  },

  async deleteProject(projectId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}`);
  },

  async fetchAdminSettings(): Promise<AdminSettings> {
    const settings = await apiClient.get<AdminSettings>('/admin/settings');
    return mapAdminSettings(settings);
  },

  async updateAdminSettings(settings: AdminSettings): Promise<AdminSettings> {
    const updated = await apiClient.put<AdminSettings>('/admin/settings', settings);
    return mapAdminSettings(updated);
  },

  async checkReferentialValueUsage(field: string, value: string): Promise<number> {
    const params = new URLSearchParams({ field, value });
    const res = await apiClient.get<{ count: number }>(`/admin/settings/check-usage?${params}`);
    return res.count;
  },

  async fetchUsers(): Promise<User[]> {
    const res = await apiClient.get<{ data: ApiUser[] }>('/admin/users');
    return (res.data ?? []).map(mapApiUser);
  },

  async createUser(user: Omit<User, 'id'> & { password: string }): Promise<User[]> {
    await apiClient.post('/admin/users', {
      lastName: user.lastName,
      firstName: user.firstName,
      position: user.position,
      profile: user.profile,
      email: user.email,
      password: user.password,
      active: user.active,
    });
    return this.fetchUsers();
  },

  async updateUser(
    userId: string,
    patch: Partial<User> & { password?: string }
  ): Promise<User[]> {
    const body: Record<string, unknown> = {};
    if (patch.lastName !== undefined) body.lastName = patch.lastName;
    if (patch.firstName !== undefined) body.firstName = patch.firstName;
    if (patch.position !== undefined) body.position = patch.position;
    if (patch.profile !== undefined) body.profile = patch.profile;
    if (patch.email !== undefined) body.email = patch.email;
    if (patch.active !== undefined) body.active = patch.active;
    if (patch.password?.trim()) body.password = patch.password.trim();
    await apiClient.put(`/admin/users/${userId}`, body);
    return this.fetchUsers();
  },

  async deleteUser(userId: string): Promise<User[]> {
    await apiClient.delete(`/admin/users/${userId}`);
    return this.fetchUsers();
  },

  async fetchAuditLogs(): Promise<AuditLogEntry[]> {
    const res = await apiClient.get<{ data: ApiAuditLog[] }>('/audit-logs');
    return (res.data ?? []).map(mapApiAuditLog);
  },

  async logExportAudit(entry: {
    projectId: string | null;
    projectLabel: string | null;
    description: string;
  }): Promise<void> {
    await apiClient.post('/audit-logs/export-events', entry);
  },
};
