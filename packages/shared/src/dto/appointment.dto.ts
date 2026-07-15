import { AppointmentStatus } from '../enums';

export interface AppointmentDto {
  id: string;
  caseId: string;
  volunteerId: string;
  citizenId: string;
  startsAt: string;
  durationMinutes: number;
  endsAt: string;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
}

export interface UpcomingCitizenAppointmentDto extends AppointmentDto {
  caseTitle: string;
  volunteerName: string | null;
}

export interface UpcomingVolunteerAppointmentDto extends AppointmentDto {
  caseTitle: string;
  citizenName: string | null;
}

export interface VolunteerAvailabilityDto {
  id: string;
  volunteerId: string;
  weekday: number;
  startTime: string;
  endTime: string;
  timezone: string;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
}
