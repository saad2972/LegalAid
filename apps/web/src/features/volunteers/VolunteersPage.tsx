import { useMemo, useState } from 'react';
import { Users as UsersIcon, Check, Minus, Plus, LayoutGrid, List } from 'lucide-react';
import { PageHeader, Card, Input, Select, IconButton, Button, SkeletonList, Alert, EmptyState } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/authStore';
import { useSupervisorCityLabel } from '@/lib/useSupervisorCityLabel';
import { useCityOptions } from '@/api/useCities';
import { Role } from '@/types';
import { useUsersList, useUpdateCapacity } from '@/features/users/hooks/useUsers';
import type { User } from '@/types';

const DEFAULT_CAPACITY = 5;

function UtilisationBar({ activeCases, capacity }: { activeCases: number; capacity: number }) {
  const pct = capacity > 0 ? Math.min(Math.round((activeCases / capacity) * 100), 100) : 0;
  const color = pct >= 90 ? 'bg-danger-solid' : pct >= 70 ? 'bg-warning-solid' : 'bg-success-solid';
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full bg-surface-hover overflow-hidden">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-content-secondary tabular-nums w-9">{pct}%</span>
    </div>
  );
}

function CapacityStepper({ volunteer }: { volunteer: User }) {
  const updateCapacity = useUpdateCapacity();
  const realCapacity = volunteer.maxActiveCases ?? DEFAULT_CAPACITY;
  const activeCases = volunteer.activeCaseCount ?? 0;
  const [capacity, setCapacity] = useState(realCapacity);

  function commit(next: number) {
    const clamped = Math.max(1, next);
    setCapacity(clamped);
    updateCapacity.mutate({ userId: volunteer.id, maxActiveCases: clamped });
  }

  return (
    <div className="flex items-center gap-2">
      <IconButton
        size="sm"
        aria-label="Decrease capacity"
        disabled={updateCapacity.isPending || capacity <= 1}
        onClick={() => commit(capacity - 1)}
      >
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      </IconButton>
      <span className="text-sm tabular-nums min-w-[3.5rem] text-center">
        {activeCases} / {capacity}
      </span>
      <IconButton size="sm" aria-label="Increase capacity" disabled={updateCapacity.isPending} onClick={() => commit(capacity + 1)}>
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      </IconButton>
    </div>
  );
}

function formatAvgResolution(days: number | null | undefined): string {
  if (days === null || days === undefined) return '—';
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

function VolunteerCard({ volunteer }: { volunteer: User }) {
  const capacity = volunteer.maxActiveCases ?? DEFAULT_CAPACITY;
  const activeCases = volunteer.activeCaseCount ?? 0;

  return (
    <Card compact>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-content-primary truncate">{volunteer.name}</p>
          <p className="text-xs text-content-secondary truncate">{volunteer.email}</p>
        </div>
      </div>

      <dl className="text-xs text-content-secondary space-y-1 mb-3">
        <div className="flex justify-between">
          <dt>Legal area</dt>
          <dd className="text-content-body capitalize">{volunteer.assignedDomains?.join(', ') || '—'}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Resolved cases</dt>
          <dd className="text-content-body tabular-nums">{volunteer.resolvedCaseCount ?? 0}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Avg. resolution time</dt>
          <dd className="text-content-body tabular-nums">{formatAvgResolution(volunteer.avgResolutionDays)}</dd>
        </div>
      </dl>

      <div className="flex items-center justify-between gap-3">
        <CapacityStepper volunteer={volunteer} />
        <UtilisationBar activeCases={activeCases} capacity={capacity} />
      </div>
    </Card>
  );
}

export default function VolunteersPage() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === Role.ADMIN;
  const supervisorCityLabel = useSupervisorCityLabel();
  const CITY_OPTIONS = useCityOptions();

  const [cityFilter, setCityFilter] = useState('');

  // Supervisors are auto-scoped to their own volunteers server-side regardless
  // of `role`/`city` (those two filters are admin-only — see users.service.ts
  // list()). Admin must explicitly ask for role=volunteer, otherwise this page
  // would show every user in the system, not just lawyers.
  const { data, isLoading, isError, refetch } = useUsersList({
    role: 'volunteer',
    ...(isAdmin && cityFilter ? { city: cityFilter } : {}),
  });
  const volunteers = data?.items ?? [];

  const [search, setSearch] = useState('');
  const [capacityOverview, setCapacityOverview] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return volunteers;
    return volunteers.filter(
      (v) => v.name.toLowerCase().includes(query) || v.email.toLowerCase().includes(query),
    );
  }, [volunteers, search]);

  const description = isAdmin
    ? 'Active volunteer lawyers across the system.'
    : `Active volunteer lawyers for ${supervisorCityLabel}.`;

  return (
    <div>
      <PageHeader
        title="Volunteers"
        description={description}
        actions={
          <>
            <Input
              aria-label="Search volunteers by name"
              placeholder="Search by name..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-56"
            />
            {isAdmin && (
              <Select
                aria-label="Filter by city"
                placeholder="All Cities"
                options={CITY_OPTIONS}
                value={cityFilter}
                onChange={(event) => setCityFilter(event.target.value)}
                className="w-40"
              />
            )}
            <Button
              variant={capacityOverview ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCapacityOverview((prev) => !prev)}
            >
              {capacityOverview ? <LayoutGrid className="w-4 h-4" aria-hidden="true" /> : <List className="w-4 h-4" aria-hidden="true" />}
              Capacity Overview
            </Button>
          </>
        }
      />

      {isLoading && <SkeletonList rows={4} label="Loading volunteers" />}
      {isError && <Alert variant="danger" title="Couldn't load volunteers" onRetry={() => refetch()} />}
      {!isLoading && !isError && filtered.length === 0 && <EmptyState icon={UsersIcon} title="No volunteers in scope" />}

      {!isLoading && filtered.length > 0 && capacityOverview && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((v) => (
            <VolunteerCard key={v.id} volunteer={v} />
          ))}
        </div>
      )}

      {!isLoading && filtered.length > 0 && !capacityOverview && (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Volunteers in scope</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Name
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Domains
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  City
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Resolved
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Avg. resolution
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Active / Capacity
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Utilisation
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.id} className="border-b border-border last:border-0 hover:bg-surface-hover transition-colors duration-fast">
                  <td className="px-4 py-3 text-content-body">{v.name}</td>
                  <td className="px-4 py-3 text-content-body capitalize">{v.assignedDomains?.join(', ') ?? '—'}</td>
                  <td className="px-4 py-3 text-content-body">{v.assignedCity ?? '—'}</td>
                  <td className="px-4 py-3 text-content-body tabular-nums">{v.resolvedCaseCount ?? 0}</td>
                  <td className="px-4 py-3 text-content-body tabular-nums">{formatAvgResolution(v.avgResolutionDays)}</td>
                  <td className="px-4 py-3">
                    <CapacityStepper volunteer={v} />
                  </td>
                  <td className="px-4 py-3">
                    <UtilisationBar activeCases={v.activeCaseCount ?? 0} capacity={v.maxActiveCases ?? DEFAULT_CAPACITY} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
