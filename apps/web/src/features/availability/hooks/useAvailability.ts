import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as availabilityApi from '../api/availability';

export function useAvailability() {
  return useQuery({
    queryKey: queryKeys.availability(),
    queryFn: availabilityApi.listAvailability,
  });
}

export function useCreateAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: availabilityApi.createAvailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.availability() });
    },
  });
}

export function useDeleteAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: availabilityApi.deleteAvailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.availability() });
    },
  });
}
