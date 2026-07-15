import { apiClient } from '@/api/client';
import type { Appointment, AppointmentStatus, UpcomingCitizenAppointment, UpcomingVolunteerAppointment } from '@/types';

// Backend's list handler (appointments.controller.ts -> getAppointmentsForCase)
// returns a raw Appointment[] via prisma.findMany — not wrapped in { items }.
export function listAppointments(caseId: string): Promise<Appointment[]> {
  return apiClient.get<Appointment[]>(`/cases/${caseId}/appointments`).then((res) => res.data);
}

// Backend's me-appointments.controller.ts branches on role: citizens get
// getUpcomingCitizenAppointments, volunteers get getUpcomingVolunteerAppointments.
// Both are raw arrays, already filtered to pending/confirmed + startsAt >= now, sorted ascending.
export function listMyUpcomingAppointments(): Promise<(UpcomingCitizenAppointment | UpcomingVolunteerAppointment)[]> {
  return apiClient
    .get<(UpcomingCitizenAppointment | UpcomingVolunteerAppointment)[]>('/appointments/me')
    .then((res) => res.data);
}

// Matches CreateAppointmentDto (apps/api/src/modules/appointments/dto/create-appointment.dto.ts)
// exactly: volunteerId is required, there is no counterpartyName field (whitelist
// validation would 400 on it).
export interface CreateAppointmentBody {
  volunteerId: string;
  startsAt: string;
  durationMinutes: number;
  notes?: string;
}

export function createAppointment(caseId: string, body: CreateAppointmentBody): Promise<Appointment> {
  return apiClient.post<Appointment>(`/cases/${caseId}/appointments`, body).then((res) => res.data);
}

// Both routes are mounted under /cases/:caseId/appointments/:appointmentId
// (appointments.controller.ts's @Controller('cases/:caseId/appointments')),
// not a bare /appointments/:id.
export function updateAppointment(
  caseId: string,
  appointmentId: string,
  body: { status?: AppointmentStatus; notes?: string },
): Promise<Appointment> {
  return apiClient.patch<Appointment>(`/cases/${caseId}/appointments/${appointmentId}`, body).then((res) => res.data);
}

export function cancelAppointment(caseId: string, appointmentId: string): Promise<void> {
  return apiClient.delete(`/cases/${caseId}/appointments/${appointmentId}`).then(() => undefined);
}
