import { apiClient } from '@/api/client';
import type { User } from '@/types';

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export function register(body: { name: string; email: string; password: string; phone?: string }): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/register', body).then((res) => res.data);
}

export function login(body: { email: string; password: string }): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/login', body).then((res) => res.data);
}

export function logout(): Promise<void> {
  return apiClient.post('/auth/logout').then(() => undefined);
}

export function refreshToken(): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/refresh').then((res) => res.data);
}

export function resetPasswordRequest(body: { email: string }): Promise<void> {
  return apiClient.post('/auth/reset-request', body).then(() => undefined);
}

export function resetPasswordConfirm(body: { token: string; password: string }): Promise<void> {
  return apiClient.post('/auth/reset-confirm', body).then(() => undefined);
}

// Matches RegisterInviteDto exactly. The real route is POST /auth/register/invite —
// there is no /auth/invite/accept route on the backend, and no GET endpoint to
// preview an invite by token before submission (see InviteAcceptPage.tsx).
export function acceptInvite(body: { token: string; name: string; password: string; phone?: string }): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/register/invite', body).then((res) => res.data);
}
