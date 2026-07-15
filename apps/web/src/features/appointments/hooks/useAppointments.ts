import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import type { AppointmentStatus } from '@/types';
import * as appointmentsApi from '../api/appointments';

export function useAppointments(caseId: string) {
  return useQuery({
    queryKey: queryKeys.appointments(caseId),
    queryFn: () => appointmentsApi.listAppointments(caseId),
  });
}

export function useMyUpcomingAppointments() {
  return useQuery({
    queryKey: queryKeys.myUpcomingAppointments(),
    queryFn: () => appointmentsApi.listMyUpcomingAppointments(),
  });
}

export function useCreateAppointment(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: appointmentsApi.CreateAppointmentBody) => appointmentsApi.createAppointment(caseId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments(caseId) });
    },
  });
}

export function useUpdateAppointment(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      appointmentsApi.updateAppointment(caseId, id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments(caseId) });
    },
  });
}

export function useCancelAppointment(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => appointmentsApi.cancelAppointment(caseId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments(caseId) });
    },
  });
}
