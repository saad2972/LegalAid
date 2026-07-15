import { apiClient } from '@/api/client';
import type { Role, User } from '@/types';

// GET /users accepts page/pageSize plus admin-only role/city filters
// (ListUsersQueryDto). Supervisor callers should never send role/city — the
// backend already auto-scopes them to their own volunteers and ignores these
// two fields for non-admin actors.
export interface UserListParams {
  page?: number;
  pageSize?: number;
  role?: Role;
  city?: string;
}

export interface UserListResult {
  items: User[];
  page: number;
  pageSize: number;
  total: number;
}

export function listUsers(params: UserListParams = {}): Promise<UserListResult> {
  return apiClient.get<UserListResult>('/users', { params }).then((res) => res.data);
}

export function inviteVolunteer(body: { email: string; city: string }): Promise<{ token: string; expiresAt: string }> {
  return apiClient.post<{ token: string; expiresAt: string }>('/users/invites', body).then((res) => res.data);
}

export function updateCapacity(userId: string, maxActiveCases: number): Promise<User> {
  return apiClient.put<User>(`/users/${userId}/capacity`, { maxActiveCases }).then((res) => res.data);
}

// Matches CreateUserDto exactly — POST /users only ever creates supervisor/admin
// accounts (citizens self-register, volunteers come through /users/invites).
export interface CreateUserBody {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: 'supervisor' | 'admin';
  supervisedCities?: string[];
  supervisedDomains?: string[];
}

export function createUser(body: CreateUserBody): Promise<User> {
  return apiClient.post<User>('/users', body).then((res) => res.data);
}

// Matches UpdateUserDto exactly. Note there is no `role` field — the backend has no
// route to change a user's role after creation, only role-specific attributes and
// activation status.
export interface UpdateUserBody {
  assignedDomains?: string[];
  assignedCity?: string;
  maxActiveCases?: number;
  supervisedCities?: string[];
  supervisedDomains?: string[];
  isActive?: boolean;
}

export function updateUser(userId: string, body: UpdateUserBody): Promise<User> {
  return apiClient.patch<User>(`/users/${userId}`, body).then((res) => res.data);
}

// DELETE /users/:id soft-deletes (deactivates) the account; the backend refuses with
// a 409 if a volunteer still has active cases assigned.
export function deactivateUser(userId: string): Promise<void> {
  return apiClient.delete(`/users/${userId}`).then(() => undefined);
}
