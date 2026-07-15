import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { getCities } from '@/api/config';

// Single source of truth for city options across the app — backed by the
// same CITIES env var the seed script uses, so a citizen's case city and a
// volunteer's assignedCity are always drawn from the same list and can
// actually match in CasesService's scope filter.
export function useCities() {
  return useQuery({
    queryKey: queryKeys.cities(),
    queryFn: getCities,
    staleTime: Infinity,
  });
}

export function useCityOptions() {
  const { data } = useCities();
  return (data ?? []).map((city) => ({ value: city, label: city }));
}
