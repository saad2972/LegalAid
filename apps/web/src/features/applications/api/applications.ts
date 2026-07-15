import { apiClient } from '@/api/client';
import type { VolunteerApplication } from '@/types';

export interface VolunteerApplicationBody {
  fullName: string;
  barLicenseNumber: string;
  email: string;
  city: string;
  password: string;
}

export function submitVolunteerApplication(body: VolunteerApplicationBody): Promise<void> {
  return apiClient.post('/auth/register/volunteer-application', body).then(() => undefined);
}

export function listApplications(): Promise<{ items: VolunteerApplication[] }> {
  return apiClient.get<{ items: VolunteerApplication[] }>('/applications').then((res) => res.data);
}

export function approveApplication(id: string): Promise<VolunteerApplication> {
  return apiClient.post<VolunteerApplication>(`/applications/${id}/approve`).then((res) => res.data);
}

export function rejectApplication(id: string): Promise<VolunteerApplication> {
  return apiClient.post<VolunteerApplication>(`/applications/${id}/reject`).then((res) => res.data);
}
