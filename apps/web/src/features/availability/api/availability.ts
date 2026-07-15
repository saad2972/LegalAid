import { apiClient } from '@/api/client';

export interface AvailabilitySlot {
  id: string;
  volunteerId: string;
  weekday: number;
  startTime: string;
  endTime: string;
  timezone: string;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
}

export interface CreateAvailabilityBody {
  weekday: number;
  startTime: string;
  endTime: string;
  timezone: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
}

export function listAvailability(): Promise<AvailabilitySlot[]> {
  return apiClient.get<AvailabilitySlot[]>('/availability').then((res) => res.data);
}

export function createAvailability(body: CreateAvailabilityBody): Promise<AvailabilitySlot> {
  return apiClient.post<AvailabilitySlot>('/availability', body).then((res) => res.data);
}

export function deleteAvailability(id: string): Promise<void> {
  return apiClient.delete(`/availability/${id}`).then(() => undefined);
}
