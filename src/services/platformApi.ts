/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AdminSettings,
  ApprovalReviewNotes,
  ApprovalStatus,
  AuditActionType,
  AuditLogEntry,
  DeleteProjectResult,
  Project,
  ProjectApprovalRequest,
  SaveProjectResult,
  User,
} from '../types';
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
  mapAdminSettings,
  mapApiAuditLog,
  mapApiProject,
  mapApiUser,
  mapApprovalRequest,
  materialMatchesApiPayload,
  materialToApiPayload,
  planActivityPeriodChanges,
  projectToApiPayload,
  projectToUpdatePayload,
} from './apiMappers';

export const AUDIT_PAGE_SIZE = 25;

export type AuditSortField =
  | 'timestamp'
  | 'userDisplayName'
  | 'actionType'
  | 'projectLabel'
  | 'description';

export interface AuditLogQuery {
  page: number;
  search?: string;
  actionType?: AuditActionType;
  projectId?: string;
  /** Bornes ISO 8601 incluses. */
  from?: string;
  to?: string;
  sortBy?: AuditSortField;
  sortOrder?: 'asc' | 'desc';
}

async function fetchActivities(projectId: string): Promise<ApiActivity[]> {
  const list = await apiClient.get<{ data: ApiActivity[] }>(`/projects/${projectId}/activities`);
  return list.data ?? [];
}

/**
 * L'API refuse une période de projet qui laisse des activités dehors : celles-ci sont
 * supprimées ou rouvertes avant, et leurs nouvelles dates partent avec le projet.
 */
async function updateProjectWithPeriod(project: Project) {
  const plan = planActivityPeriodChanges(project, await fetchActivities(project.id));
  for (const id of plan.removedIds) {
    await apiClient.delete(`/projects/${project.id}/activities/${id}`);
  }
  for (const { id, payload } of plan.reopened) {
    await apiClient.put(`/projects/${project.id}/activities/${id}`, payload);
  }
  return apiClient.putFull<ApiProject | { message: string }>(`/projects/${project.id}`, {
    ...projectToUpdatePayload(project),
    ...(plan.activityDates.length > 0 ? { activityDates: plan.activityDates } : {}),
  });
}

async function syncActivities(projectId: string, project: Project): Promise<void> {
  const serverActivities = await fetchActivities(projectId);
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

  async saveProject(project: Project, isEdit: boolean): Promise<SaveProjectResult> {
    if (isEdit) {
      const { status, data } = await updateProjectWithPeriod(project);
      // Seuls les champs sensibles attendent la validation : activités et matériels
      // sont enregistrés directement, que la réponse soit 200 ou 202.
      await syncActivities(project.id, project);
      await syncMaterials(project.id, project);
      const saved = await this.fetchProject(project.id);
      if (status === 202) {
        return { type: 'pending', message: (data as { message: string }).message, project: saved };
      }
      return { type: 'saved', project: saved };
    } else {
      const { status, data } = await apiClient.postFull<ApiProject | { message: string }>(
        '/projects',
        {
          ...projectToApiPayload(project),
          // Conservés dans la demande et créés à l'approbation (ignorés si création directe)
          activities: project.activities.map(activityToApiPayload),
          materials: (project.materials ?? []).map(materialToApiPayload),
        }
      );
      if (status === 202) {
        return { type: 'pending', message: (data as { message: string }).message };
      }
      const projectId = (data as ApiProject).id;
      await syncActivities(projectId, project);
      await syncMaterials(projectId, project);
      return { type: 'saved', project: await this.fetchProject(projectId) };
    }
  },

  async deleteProject(projectId: string): Promise<DeleteProjectResult> {
    const { status, data } = await apiClient.deleteFull<{ message: string } | undefined>(
      `/projects/${projectId}`
    );
    if (status === 202) {
      return { type: 'pending', message: (data as { message: string }).message };
    }
    return { type: 'deleted' };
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

  async fetchAuditLogs(query: AuditLogQuery): Promise<{ entries: AuditLogEntry[]; total: number }> {
    const params = new URLSearchParams({ pageSize: String(AUDIT_PAGE_SIZE) });
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value));
    }
    const res = await apiClient.get<{ data: ApiAuditLog[]; total: number }>(
      `/audit-logs?${params}`
    );
    return { entries: (res.data ?? []).map(mapApiAuditLog), total: res.total ?? 0 };
  },

  async logExportAudit(entry: {
    projectId: string | null;
    projectLabel: string | null;
    description: string;
  }): Promise<void> {
    await apiClient.post('/audit-logs/export-events', entry);
  },

  // ─── Approval requests ──────────────────────────────────────────────────────

  async getApprovalRequests(filters?: { status?: ApprovalStatus }): Promise<ProjectApprovalRequest[]> {
    const params = filters?.status ? `?status=${filters.status}` : '';
    const res = await apiClient.get<{ data: unknown[]; total: number }>(
      `/approval-requests${params}`
    );
    return (res.data ?? []).map(mapApprovalRequest);
  },

  async getPendingApprovalCount(): Promise<number> {
    const res = await apiClient.get<{ count: number }>('/approval-requests/pending-count');
    return res.count;
  },

  async approveApprovalRequest(
    id: string,
    overrides?: Record<string, unknown>,
    note?: string
  ): Promise<void> {
    await apiClient.post(`/approval-requests/${id}/approve`, {
      ...(overrides ? { overrides } : {}),
      ...(note ? { note } : {}),
    });
  },

  async markApprovalDecisionsSeen(): Promise<void> {
    await apiClient.post('/approval-requests/mark-seen', {});
  },

  async rejectApprovalRequest(id: string, reviewNotes: ApprovalReviewNotes): Promise<void> {
    await apiClient.post(`/approval-requests/${id}/reject`, reviewNotes);
  },

  async resubmitApprovalRequest(
    id: string,
    payload: Record<string, unknown>
  ): Promise<ProjectApprovalRequest> {
    const raw = await apiClient.put<unknown>(`/approval-requests/${id}/resubmit`, { payload });
    return mapApprovalRequest(raw);
  },

  async cancelApprovalRequest(id: string): Promise<void> {
    await apiClient.delete(`/approval-requests/${id}`);
  },
};
