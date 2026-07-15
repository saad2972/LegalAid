import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as reportsApi from '../api/reports';
import type { ReportName, ReportFilters } from '../api/reports';

export function useCaseVolumeReport(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: queryKeys.reports('case-volume', filters),
    queryFn: () => reportsApi.getCaseVolume(filters),
  });
}

export function useResolutionTimeReport(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: queryKeys.reports('resolution-time', filters),
    queryFn: () => reportsApi.getResolutionTime(filters),
  });
}

export function useOutcomesReport(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: queryKeys.reports('outcomes', filters),
    queryFn: () => reportsApi.getOutcomes(filters),
  });
}

export function useUtilisationReport(filters: Pick<ReportFilters, 'city'> = {}) {
  return useQuery({
    queryKey: queryKeys.reports('utilisation', filters),
    queryFn: () => reportsApi.getUtilisation(filters),
  });
}

export function downloadReportCsv(name: ReportName, filters: ReportFilters = {}): void {
  reportsApi.exportReportCsv(name, filters).then((blob) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  });
}
