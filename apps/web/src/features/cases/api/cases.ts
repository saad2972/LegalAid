import { apiClient } from '@/api/client';
import type { Case, CaseStatus } from '@/types';

export interface CaseListResult {
  items: Case[];
  total: number;
}

export interface CaseListFilters {
  status?: CaseStatus;
  view?: 'mine' | 'queue' | 'all';
  domain?: string;
  urgency?: string;
  city?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export function listCases(filters: CaseListFilters = {}): Promise<CaseListResult> {
  return apiClient.get<CaseListResult>('/cases', { params: filters }).then((res) => res.data);
}

export function getCase(id: string): Promise<Case> {
  return apiClient.get<Case>(`/cases/${id}`).then((res) => res.data);
}

export function getUrgentAlerts(): Promise<Case[]> {
  return apiClient.get<Case[]>('/cases/urgent-alerts').then((res) => res.data);
}

export interface OutcomePrediction {
  likelihood: 'low' | 'medium' | 'high';
  rationale: string;
}

export function getOutcomePrediction(id: string): Promise<OutcomePrediction> {
  return apiClient.get<OutcomePrediction>(`/cases/${id}/outcome-prediction`).then((res) => res.data);
}

export interface CityBottleneck {
  city: string;
  assignedCases: number;
  capacity: number;
  utilisation: number;
}

export function getCityBottlenecks(): Promise<CityBottleneck[]> {
  return apiClient.get<CityBottleneck[]>('/cases/city-bottlenecks').then((res) => res.data);
}

export interface AdminDashboardSummary {
  totalActiveCases: number;
  unassignedCases: number;
  activeVolunteers: number;
  totalUsers: number;
}

export function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  return apiClient.get<AdminDashboardSummary>('/cases/admin-dashboard-summary').then((res) => res.data);
}

export interface CreateCaseBody {
  description: string;
  city: string;
}

export function createCase(body: CreateCaseBody): Promise<Case> {
  return apiClient.post<Case>('/cases', body).then((res) => res.data);
}

export function claimCase(id: string): Promise<Case> {
  return apiClient.post<Case>(`/cases/${id}/claim`).then((res) => res.data);
}

export function assignCase(id: string, body: { volunteerId: string; reason?: string }): Promise<Case> {
  return apiClient.post<Case>(`/cases/${id}/assign`, body).then((res) => res.data);
}

export function releaseCase(id: string): Promise<Case> {
  return apiClient.post<Case>(`/cases/${id}/release`).then((res) => res.data);
}

export interface TransitionCaseBody {
  toState: CaseStatus;
  reason?: string;
  domain?: string;
  urgency?: string;
}

export function transitionCase(id: string, body: TransitionCaseBody): Promise<Case> {
  return apiClient.post<Case>(`/cases/${id}/transition`, body).then((res) => res.data);
}

export interface SubmitOutcomeBody {
  outcome: 'favourable' | 'unfavourable' | 'withdrawn';
  notes: string;
}

export function submitOutcome(id: string, body: SubmitOutcomeBody): Promise<Case> {
  return apiClient.post<Case>(`/cases/${id}/outcome`, body).then((res) => res.data);
}
