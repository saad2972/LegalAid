import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as casesApi from '../api/cases';
import type { CaseListFilters } from '../api/cases';

export function useCasesList(filters: CaseListFilters = {}) {
  return useQuery({
    queryKey: queryKeys.cases(filters),
    queryFn: () => casesApi.listCases(filters),
  });
}

export function useCase(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.case(id ?? ''),
    queryFn: () => casesApi.getCase(id!),
    enabled: Boolean(id),
  });
}

export function useUrgentAlerts() {
  return useQuery({
    queryKey: ['cases', 'urgent-alerts'],
    queryFn: casesApi.getUrgentAlerts,
  });
}

export function useOutcomePrediction(caseId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['cases', caseId, 'outcome-prediction'],
    queryFn: () => casesApi.getOutcomePrediction(caseId!),
    enabled: Boolean(caseId) && enabled,
  });
}

export function useCityBottlenecks() {
  return useQuery({
    queryKey: ['cases', 'city-bottlenecks'],
    queryFn: casesApi.getCityBottlenecks,
  });
}

export function useAdminDashboardSummary() {
  return useQuery({
    queryKey: ['cases', 'admin-dashboard-summary'],
    queryFn: casesApi.getAdminDashboardSummary,
  });
}

function useInvalidateCase(caseId: string) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.case(caseId) });
    queryClient.invalidateQueries({ queryKey: ['cases'] });
  };
}

export function useCreateCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: casesApi.createCase,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}

export function useClaimCase(caseId: string) {
  const invalidate = useInvalidateCase(caseId);
  return useMutation({
    mutationFn: () => casesApi.claimCase(caseId),
    onSuccess: invalidate,
  });
}

export function useAssignCase(caseId: string) {
  const invalidate = useInvalidateCase(caseId);
  return useMutation({
    mutationFn: (body: { volunteerId: string; reason?: string }) => casesApi.assignCase(caseId, body),
    onSuccess: invalidate,
  });
}

export function useReleaseCase(caseId: string) {
  const invalidate = useInvalidateCase(caseId);
  return useMutation({
    mutationFn: () => casesApi.releaseCase(caseId),
    onSuccess: invalidate,
  });
}

export function useTransitionCase(caseId: string) {
  const invalidate = useInvalidateCase(caseId);
  return useMutation({
    mutationFn: (body: Parameters<typeof casesApi.transitionCase>[1]) => casesApi.transitionCase(caseId, body),
    onSuccess: invalidate,
  });
}

export function useSubmitOutcome(caseId: string) {
  const invalidate = useInvalidateCase(caseId);
  return useMutation({
    mutationFn: (body: casesApi.SubmitOutcomeBody) => casesApi.submitOutcome(caseId, body),
    onSuccess: invalidate,
  });
}
