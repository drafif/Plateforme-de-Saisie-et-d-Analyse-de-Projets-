/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ApiErrorBody, AuthTokens, AuthUserSummary, RefreshTokenResponse } from '../types';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'user';

export class ApiClientError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

type SessionExpiredHandler = () => void;

class ApiClient {
  private baseURL: string;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;
  private onSessionExpired: SessionExpiredHandler | null = null;

  constructor() {
    this.baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';
    this.loadTokens();
  }

  setSessionExpiredHandler(handler: SessionExpiredHandler | null): void {
    this.onSessionExpired = handler;
  }

  private loadTokens(): void {
    this.accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    this.refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private saveTokens(tokens: AuthTokens): void {
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(tokens.user));
  }

  private persistAccessTokens(accessToken: string, refreshToken: string): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  clearTokens(): void {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  getStoredUser(): AuthUserSummary | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUserSummary;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    return Boolean(this.accessToken && this.refreshToken);
  }

  private async parseErrorResponse(response: Response): Promise<ApiClientError> {
    let message = `Erreur HTTP ${response.status}`;
    let details: unknown;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body?.error) message = body.error;
      details = body?.details;
    } catch {
      /* corps non JSON */
    }
    return new ApiClientError(message, response.status, details);
  }

  private async fetchWithAuth(
    endpoint: string,
    options: RequestInit,
    retryOn401: boolean
  ): Promise<Response> {
    const headers = new Headers(options.headers);
    if (!headers.has('Content-Type') && options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }
    if (this.accessToken) {
      headers.set('Authorization', `Bearer ${this.accessToken}`);
    }

    let response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (response.status === 401 && retryOn401 && this.refreshToken) {
      const refreshed = await this.refreshAccessToken();
      if (refreshed) {
        headers.set('Authorization', `Bearer ${this.accessToken}`);
        response = await fetch(`${this.baseURL}${endpoint}`, {
          ...options,
          headers,
          credentials: 'include',
        });
      } else {
        this.handleSessionExpired();
        throw new ApiClientError('Session expirée', 401);
      }
    }

    return response;
  }

  private handleSessionExpired(): void {
    this.clearTokens();
    if (this.onSessionExpired) {
      this.onSessionExpired();
      return;
    }
    window.location.href = '/';
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const isAuthRefresh = endpoint === '/auth/refresh';
    const response = await this.fetchWithAuth(endpoint, options, !isAuthRefresh);

    if (!response.ok) {
      throw await this.parseErrorResponse(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    if (!text) {
      return undefined as T;
    }

    return JSON.parse(text) as T;
  }

  async requestFull<T>(endpoint: string, options: RequestInit = {}): Promise<{ status: number; data: T }> {
    const isAuthRefresh = endpoint === '/auth/refresh';
    const response = await this.fetchWithAuth(endpoint, options, !isAuthRefresh);

    if (!response.ok) {
      throw await this.parseErrorResponse(response);
    }

    if (response.status === 204) {
      return { status: 204, data: undefined as T };
    }

    const text = await response.text();
    if (!text) {
      return { status: response.status, data: undefined as T };
    }

    return { status: response.status, data: JSON.parse(text) as T };
  }

  async postFull<T>(endpoint: string, data?: unknown): Promise<{ status: number; data: T }> {
    return this.requestFull<T>(endpoint, {
      method: 'POST',
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  }

  async putFull<T>(endpoint: string, data: unknown): Promise<{ status: number; data: T }> {
    return this.requestFull<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteFull<T>(endpoint: string): Promise<{ status: number; data: T }> {
    return this.requestFull<T>(endpoint, { method: 'DELETE' });
  }

  private async refreshAccessToken(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.doRefreshAccessToken().finally(() => {
      this.refreshPromise = null;
    });

    return this.refreshPromise;
  }

  private async doRefreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) return false;

    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
        credentials: 'include',
      });

      if (!response.ok) return false;

      const data = (await response.json()) as RefreshTokenResponse;
      if (!data.accessToken || !data.refreshToken) return false;

      this.persistAccessTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      return false;
    }
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  }

  async put<T>(endpoint: string, data: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const tokens = await this.post<AuthTokens>('/auth/login', { email, password });
    this.saveTokens(tokens);
    return tokens;
  }

  async logout(): Promise<void> {
    const refreshToken = this.refreshToken;
    try {
      if (refreshToken) {
        await this.post('/auth/logout', { refreshToken });
      }
    } finally {
      this.clearTokens();
      if (this.onSessionExpired) {
        this.onSessionExpired();
      } else {
        window.location.href = '/';
      }
    }
  }
}

export const apiClient = new ApiClient();
