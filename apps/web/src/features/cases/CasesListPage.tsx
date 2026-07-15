import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus, Inbox } from 'lucide-react';
import {
  PageHeader,
  Card,
  StatusBadge,
  UrgencyBadge,
  EmptyState,
  SkeletonList,
  Alert,
  Input,
  Select,
  Tabs,
  TabsList,
  TabsTrigger,
  buttonBase,
  buttonSizes,
  buttonVariants,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { Role } from '@/types';
import type { Case, CaseStatus } from '@/types';
import { useAuthStore } from '@/stores/authStore';
import { useSupervisorCityLabel } from '@/lib/useSupervisorCityLabel';
import { useCityOptions } from '@/api/useCities';
import { useCasesList } from './hooks/useCases';

const STATUS_OPTIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'TRIAGED', label: 'Triaged' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'AWAITING_CITIZEN', label: 'Awaiting citizen' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

const DOMAIN_OPTIONS = [
  { value: 'family', label: 'Family' },
  { value: 'tenancy', label: 'Tenancy' },
  { value: 'employment', label: 'Employment' },
  { value: 'immigration', label: 'Immigration' },
  { value: 'other', label: 'Other' },
];

const SORT_OPTIONS = [
  { value: 'updatedAt', label: 'Last updated' },
  { value: 'urgency', label: 'Urgency' },
  { value: 'domain', label: 'Domain' },
  { value: 'status', label: 'Status' },
];

const URGENCY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const ACTIVE_STATUSES: CaseStatus[] = ['NEW', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_CITIZEN'];
const RESOLVED_STATUSES: CaseStatus[] = ['RESOLVED', 'CLOSED'];
const URGENCY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

function sortCases(cases: Case[], sortBy: string): Case[] {
  const sorted = [...cases];
  switch (sortBy) {
    case 'urgency':
      return sorted.sort((a, b) => (URGENCY_RANK[a.urgency] ?? 3) - (URGENCY_RANK[b.urgency] ?? 3));
    case 'domain':
      return sorted.sort((a, b) => (a.domain ?? '').localeCompare(b.domain ?? ''));
    case 'status':
      return sorted.sort((a, b) => a.status.localeCompare(b.status));
    default:
      return sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
}

export default function CasesListPage() {
  const user = useAuthStore((state) => state.user);
  const isCitizen = user?.role === Role.CITIZEN;
  const isVolunteer = user?.role === Role.VOLUNTEER;
  const isSupervisor = user?.role === Role.SUPERVISOR;
  const isAdmin = user?.role === Role.ADMIN;
  const supervisorCityLabel = useSupervisorCityLabel();

  const CITY_OPTIONS = useCityOptions();
  const isDirectory = isSupervisor || isAdmin;

  const [tab, setTab] = useState<'active' | 'resolved'>('active');
  const [status, setStatus] = useState('');
  const [domain, setDomain] = useState('');
  const [urgency, setUrgency] = useState('');
  const [city, setCity] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useCasesList({
    ...(isVolunteer ? { view: 'mine' as const } : {}),
    ...(!isVolunteer && status ? { status: status as CaseStatus } : {}),
    ...(domain ? { domain } : {}),
    ...(!isVolunteer && urgency ? { urgency } : {}),
    ...(isAdmin && city ? { city } : {}),
    ...(isDirectory && search ? { search } : {}),
  });
  const cases = data?.items ?? [];

  const tabbedCases = useMemo(() => {
    if (!isVolunteer) return cases;
    const statuses = tab === 'active' ? ACTIVE_STATUSES : RESOLVED_STATUSES;
    return cases.filter((c) => (statuses as string[]).includes(c.status));
  }, [cases, tab, isVolunteer]);

  const sortedCases = useMemo(
    () => (isVolunteer ? sortCases(tabbedCases, sortBy) : sortCases(tabbedCases, 'updatedAt')),
    [tabbedCases, sortBy, isVolunteer],
  );

  const filters = (
    <div className="flex items-center gap-2 flex-wrap">
      {isDirectory && (
        <Input
          aria-label="Search by Case ID or Citizen Name"
          placeholder="Search by Case ID or Citizen Name..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className="w-64"
        />
      )}
      {isAdmin && (
        <Select
          aria-label="Filter by city"
          placeholder="All Cities"
          options={CITY_OPTIONS}
          value={city}
          onChange={(event) => setCity(event.target.value)}
          className="w-40"
        />
      )}
      <Select
        aria-label="Filter by domain"
        placeholder="All domains"
        options={DOMAIN_OPTIONS}
        value={domain}
        onChange={(event) => setDomain(event.target.value)}
        className="w-44"
      />
      {isVolunteer ? (
        <Select
          aria-label="Sort by"
          options={SORT_OPTIONS}
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
          className="w-44"
        />
      ) : (
        <>
          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="w-48"
          />
          <Select
            aria-label="Filter by urgency"
            placeholder="All urgencies"
            options={URGENCY_OPTIONS}
            value={urgency}
            onChange={(event) => setUrgency(event.target.value)}
            className="w-40"
          />
        </>
      )}
    </div>
  );

  const directorySubheading = isSupervisor
    ? `All cases registered in ${supervisorCityLabel}`
    : 'All cases registered in the system';

  return (
    <div>
      <PageHeader title={isCitizen || isVolunteer ? 'My Cases' : 'Case Directory'} />

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        {isCitizen && <p className="text-sm text-content-secondary">List of all your cases</p>}
        {isDirectory && <p className="text-sm text-content-secondary">{directorySubheading}</p>}
        {!isCitizen && !isDirectory && <div />}
        <div className="flex items-center gap-2 shrink-0">
          {filters}
          {isCitizen && (
            <Link to="/cases/new" className={cn(buttonBase, buttonSizes.md, buttonVariants.primary)}>
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              Submit New Case
            </Link>
          )}
        </div>
      </div>

      {isVolunteer && (
        <Tabs value={tab} onValueChange={(value) => setTab(value as 'active' | 'resolved')} className="mb-6">
          <TabsList>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="resolved">Resolved</TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      {isLoading && <SkeletonList rows={6} label="Loading cases" />}
      {isError && <Alert variant="danger" title="Couldn't load cases" onRetry={() => refetch()} />}
      {!isLoading && !isError && sortedCases.length === 0 && (
        <EmptyState
          icon={Inbox}
          title={
            isCitizen
              ? "You haven't submitted a case yet"
              : isDirectory
                ? 'No cases match your filter criteria.'
                : 'No cases found'
          }
        />
      )}

      {!isLoading && sortedCases.length > 0 && (
        <div className="space-y-2">
          {sortedCases.map((c) => (
            <Link key={c.id} to={`/cases/${c.id}`}>
              <Card interactive compact>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-content-primary truncate">{c.title}</p>
                    <p className="text-xs text-content-secondary mt-0.5">
                      {c.domain ?? 'Not yet triaged'} · {c.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {c.status === 'TRIAGED' && !c.assignedVolunteerId && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-200 text-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-pulse" aria-hidden="true" />
                        Unclaimed
                      </span>
                    )}
                    <UrgencyBadge urgency={c.urgency} size="sm" />
                    <StatusBadge status={c.status} size="sm" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
