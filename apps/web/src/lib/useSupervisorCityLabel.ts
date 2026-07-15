import { useAuthStore } from '@/stores/authStore';

// A supervisor's supervisedCities is almost always a single city in
// practice, but the field is an array — join defensively rather than assume
// cardinality 1, so this label never silently drops a supervisor's other cities.
export function useSupervisorCityLabel(): string {
  const cities = useAuthStore((state) => state.user?.supervisedCities);
  if (!cities || cities.length === 0) return 'your city';
  return cities.join(' / ');
}
