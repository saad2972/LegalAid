import { apiClient } from '@/api/client';

export function getCities(): Promise<string[]> {
  return apiClient.get<{ cities: string[] }>('/config/cities').then((res) => res.data.cities);
}
