import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as applicationsApi from '../api/applications';

export function useApplicationsList() {
  return useQuery({
    queryKey: queryKeys.applications(),
    queryFn: applicationsApi.listApplications,
  });
}

export function useSubmitVolunteerApplication() {
  return useMutation({
    mutationFn: applicationsApi.submitVolunteerApplication,
  });
}

export function useApproveApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applicationsApi.approveApplication,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.applications() }),
  });
}

export function useRejectApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applicationsApi.rejectApplication,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.applications() }),
  });
}
