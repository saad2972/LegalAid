import { apiClient } from '@/api/client';
import type { ChartPoint } from '@/types';

interface CaseVolumeRow {
  groupKey: string;
  count: number;
}

interface ResolutionTimeCaseRow {
  caseId: string;
  volunteer: string;
  status: string;
  daysToResolve: number;
}

interface ResolutionTimeResponse {
  median: number;
  p90: number;
  cases: ResolutionTimeCaseRow[];
}

interface OutcomeRow {
  outcome: string;
  count: number;
}

export interface UtilisationPoint {
  volunteerId: string;
  volunteerName: string;
  assignedCases: number;
  capacity: number;
  utilisation: number;
}

export interface ResolutionTimeReport {
  median: number;
  p90: number;
  items: ChartPoint[];
}

export interface ReportFilters {
  from?: string;
  to?: string;
  city?: string;
}

function capitalize(value: string): string {
  return value.length ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export function getCaseVolume(filters: ReportFilters = {}): Promise<ChartPoint[]> {
  return apiClient.get<CaseVolumeRow[]>('/reports/case-volume', { params: filters }).then((res) =>
    res.data.map((row) => ({ label: row.groupKey, value: row.count })),
  );
}

export function getResolutionTime(filters: ReportFilters = {}): Promise<ResolutionTimeReport> {
  return apiClient.get<ResolutionTimeResponse>('/reports/resolution-time', { params: filters }).then((res) => ({
    median: res.data.median,
    p90: res.data.p90,
    items: res.data.cases.map((c) => ({ label: c.caseId.slice(0, 8), value: c.daysToResolve })),
  }));
}

export function getOutcomes(filters: ReportFilters = {}): Promise<ChartPoint[]> {
  return apiClient.get<OutcomeRow[]>('/reports/outcomes', { params: filters }).then((res) =>
    res.data.map((row) => ({ label: capitalize(row.outcome), value: row.count })),
  );
}

export function getUtilisation(filters: Pick<ReportFilters, 'city'> = {}): Promise<UtilisationPoint[]> {
  return apiClient.get<UtilisationPoint[]>('/reports/utilisation', { params: filters }).then((res) => res.data);
}

export type ReportName =
  | 'case-volume'
  | 'resolution-time'
  | 'outcomes'
  | 'utilisation'
  | 'case-state-history'
  | 'ai-interaction-log';

export function exportReportCsv(name: ReportName, filters: ReportFilters = {}): Promise<Blob> {
  return apiClient
    .get(`/reports/${name}`, { params: filters, headers: { Accept: 'text/csv' }, responseType: 'blob' })
    .then((res) => res.data);
}
