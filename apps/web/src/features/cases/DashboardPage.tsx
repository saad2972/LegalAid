import { Link } from 'react-router-dom';
import { FolderPlus, Inbox, Files, Compass, Loader, CheckCircle2, CalendarClock, FileCheck, ShieldAlert, AlertTriangle, Users as UsersIcon } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader, SectionHeader, Card, StatusBadge, UrgencyBadge, EmptyState, SkeletonList, Alert, buttonBase, buttonSizes, buttonVariants } from '@/components/ui';
import { cn } from '@/lib/cn';
import { Role } from '@/types';
import { useCasesList, useUrgentAlerts, useCityBottlenecks, useAdminDashboardSummary } from './hooks/useCases';
import { useUsersList } from '@/features/users/hooks/useUsers';
import { useApplicationsList } from '@/features/applications/hooks/useApplications';
import { useMyUpcomingAppointments } from '@/features/appointments/hooks/useAppointments';
import VolunteerDashboard from './VolunteerDashboard';

function formatRelativeDay(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

function InfoCard({
  icon: Icon,
  label,
  count,
}: {
  icon: typeof Files;
  label: string;
  count: number;
}) {
  return (
    <Card compact>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-brand-primary" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-semibold text-content-primary tabular-nums">{count}</p>
          <p className="text-xs text-content-secondary truncate">{label}</p>
        </div>
      </div>
    </Card>
  );
}

function CitizenDashboard() {
  const user = useAuthStore((state) => state.user);
  const { data, isLoading, isError, refetch } = useCasesList();
  const cases = data?.items ?? [];

  const appointmentsQuery = useMyUpcomingAppointments();
  const upcomingAppointments = appointmentsQuery.data ?? [];
  const nextAppointment = upcomingAppointments[0];

  const triagedCount = cases.filter((c) => c.status === 'TRIAGED').length;
  const inProgressCount = cases.filter((c) => ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_CITIZEN'].includes(c.status)).length;
  const resolvedCount = cases.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status)).length;

  return (
    <div>
      <PageHeader title="Dashboard" />

      <Card className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-content-primary mb-1">
              Hello, {user?.name ?? 'there'}, welcome to your LegalAid Dashboard.
            </h2>
            <p className="text-sm text-content-secondary">
              Track your case progress, upload documents, and connect with volunteer lawyers.
            </p>
          </div>
          <Link
            to="/cases/new"
            className={cn(buttonBase, buttonSizes.lg, 'bg-black text-white hover:bg-slate-800 active:bg-slate-900 shrink-0')}
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            Submit New Case
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <InfoCard icon={Files} label="All Cases" count={cases.length} />
        <InfoCard icon={Compass} label="Triaged (Waiting for Lawyer)" count={triagedCount} />
        <InfoCard icon={Loader} label="In Progress" count={inProgressCount} />
        <InfoCard icon={CheckCircle2} label="Resolved Cases" count={resolvedCount} />
      </div>

      <div className="mb-6">
        <SectionHeader title="Upcoming Appointments" />
        {appointmentsQuery.isLoading && <SkeletonList rows={1} label="Loading appointments" />}
        {appointmentsQuery.isError && (
          <Alert variant="danger" title="Couldn't load appointments" onRetry={() => appointmentsQuery.refetch()} />
        )}
        {!appointmentsQuery.isLoading && !appointmentsQuery.isError && !nextAppointment && (
          <Card compact>
            <p className="text-sm text-content-secondary">No appointments yet.</p>
          </Card>
        )}
        {!appointmentsQuery.isLoading && nextAppointment && (
          <Card compact>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5 text-brand-primary" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-content-primary">
                  {'volunteerName' in nextAppointment ? nextAppointment.volunteerName ?? 'Volunteer lawyer' : 'Volunteer lawyer'}
                </p>
                <p className="text-xs text-content-secondary mt-0.5">
                  {format(new Date(nextAppointment.startsAt), 'd MMM yyyy · h:mm a')} · {nextAppointment.caseTitle}
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>

      <SectionHeader title="My cases" />

      {isLoading && <SkeletonList rows={3} label="Loading your cases" />}

      {isError && <Alert variant="danger" title="Couldn't load your cases" onRetry={() => refetch()} />}

      {!isLoading && !isError && cases.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="You haven't submitted a case yet"
          description="Click 'Submit New Case' to start."
        />
      )}

      {!isLoading && !isError && cases.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:gap-6">
          {cases.map((c) => (
            <Link key={c.id} to={`/cases/${c.id}`}>
              <Card interactive>
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-base font-medium text-content-primary truncate">{c.title}</p>
                    <p className="text-xs text-content-secondary mt-1">
                      {c.domain ?? 'Not yet triaged'} · Last activity {formatRelativeDay(c.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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

function SupervisorDashboard() {
  const user = useAuthStore((state) => state.user);
  const casesQuery = useCasesList();
  // The backend auto-scopes GET /users for supervisor callers to their own
  // volunteers; ListUsersQueryDto only accepts page/pageSize, so no role/scope
  // params are sent here (they would 400 under forbidNonWhitelisted).
  const volunteersQuery = useUsersList();
  const applicationsQuery = useApplicationsList();
  const urgentAlertsQuery = useUrgentAlerts();

  const cases = casesQuery.data?.items ?? [];
  const volunteers = volunteersQuery.data?.items ?? [];
  const pendingApplications = (applicationsQuery.data?.items ?? []).filter((a) => a.status === 'pending');
  const urgentAlerts = urgentAlertsQuery.data ?? [];

  const unassignedCount = cases.filter((c) => c.status === 'TRIAGED').length;
  const inProgressCount = cases.filter((c) => ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_CITIZEN'].includes(c.status)).length;
  const resolvedCount = cases.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status)).length;

  return (
    <div>
      <PageHeader title="Dashboard" />

      <Card className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-content-primary mb-1">
              Hello, {user?.name ?? 'there'}, welcome to your LegalAid Supervisor Dashboard.
            </h2>
            <p className="text-sm text-content-secondary">
              Manage your city's active caseload, review pending volunteer applications, and confirm case resolutions.
            </p>
          </div>
          <Link
            to="/applications"
            className={cn(
              buttonBase,
              buttonSizes.lg,
              'bg-black text-white hover:bg-slate-800 active:bg-slate-900 shrink-0 relative',
            )}
          >
            <FileCheck className="w-4 h-4" aria-hidden="true" />
            Review Pending Applications
            {pendingApplications.length > 0 && (
              <span className="absolute -top-2 -right-2 min-w-[1.25rem] h-5 px-1 rounded-full bg-danger-solid text-white text-xs font-semibold flex items-center justify-center">
                {pendingApplications.length}
              </span>
            )}
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <InfoCard icon={Inbox} label="Unassigned Cases" count={unassignedCount} />
        <InfoCard icon={Loader} label="In Progress" count={inProgressCount} />
        <InfoCard icon={CheckCircle2} label="Resolved" count={resolvedCount} />
        <InfoCard icon={FileCheck} label="Pending Applications" count={pendingApplications.length} />
      </div>

      <div className="mb-6">
        <SectionHeader title="Urgent Alerts" />
        {urgentAlertsQuery.isLoading && <SkeletonList rows={2} label="Loading urgent alerts" />}
        {urgentAlertsQuery.isError && (
          <Alert variant="danger" title="Couldn't load urgent alerts" onRetry={() => urgentAlertsQuery.refetch()} />
        )}
        {!urgentAlertsQuery.isLoading && !urgentAlertsQuery.isError && urgentAlerts.length === 0 && (
          <Card compact>
            <div className="flex items-center gap-2 text-sm text-content-secondary">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              All urgent cases are currently managed.
            </div>
          </Card>
        )}
        {!urgentAlertsQuery.isLoading && urgentAlerts.length > 0 && (
          <div className="space-y-2">
            {urgentAlerts.map((c) => (
              <Link key={c.id} to={`/cases/${c.id}`}>
                <Card interactive compact className="border-l-4 border-danger-solid">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-danger-fg shrink-0" aria-hidden="true" />
                      <p className="text-sm font-medium text-content-primary truncate">{c.title}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SectionHeader title="Cases in scope" />
          {casesQuery.isLoading && <SkeletonList rows={5} label="Loading cases" />}
          {casesQuery.isError && <Alert variant="danger" title="Couldn't load cases" onRetry={() => casesQuery.refetch()} />}
          {!casesQuery.isLoading && !casesQuery.isError && cases.length === 0 && (
            <EmptyState icon={Inbox} title="No cases in scope." />
          )}
          {!casesQuery.isLoading && cases.length > 0 && (
            <div className="space-y-2">
              {cases.map((c) => (
                <Link key={c.id} to={`/cases/${c.id}`}>
                  <Card interactive compact>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-content-primary truncate">{c.title}</p>
                      <div className="flex items-center gap-2 shrink-0">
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

        <div>
          <SectionHeader title="Volunteer capacity" />
          {volunteersQuery.isLoading && <SkeletonList rows={3} label="Loading volunteers" />}
          {!volunteersQuery.isLoading && volunteers.length === 0 && <EmptyState icon={Inbox} title="No volunteers in scope." />}
          {!volunteersQuery.isLoading && volunteers.length > 0 && (
            <Card compact>
              <ul className="divide-y divide-border">
                {volunteers.map((v) => (
                  <li key={v.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-content-body">{v.name}</span>
                    <span className="text-content-secondary tabular-nums">
                      {v.activeCaseCount ?? 0} / {v.maxActiveCases ?? 5}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const user = useAuthStore((state) => state.user);
  const summaryQuery = useAdminDashboardSummary();
  const bottlenecksQuery = useCityBottlenecks();
  const urgentAlertsQuery = useUrgentAlerts();
  const usersQuery = useUsersList();

  const summary = summaryQuery.data;
  const bottlenecks = bottlenecksQuery.data ?? [];
  const urgentAlerts = urgentAlertsQuery.data ?? [];
  const totalUsers = usersQuery.data?.total ?? summary?.totalUsers ?? 0;

  return (
    <div>
      <PageHeader title="Dashboard" />

      <Card className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-content-primary mb-1">
              Hello, {user?.name ?? 'there'}, welcome to your LegalAid Admin Dashboard.
            </h2>
            <p className="text-sm text-content-secondary">
              Monitor platform-wide caseloads, manage user access, and track national legal aid impact.
            </p>
          </div>
          <Link
            to="/users"
            className={cn(buttonBase, buttonSizes.lg, 'bg-black text-white hover:bg-slate-800 active:bg-slate-900 shrink-0')}
          >
            <UsersIcon className="w-4 h-4" aria-hidden="true" />
            Manage System Users
          </Link>
        </div>
      </Card>

      {summaryQuery.isLoading && <SkeletonList rows={1} label="Loading platform summary" />}
      {summaryQuery.isError && (
        <Alert variant="danger" title="Couldn't load platform summary" onRetry={() => summaryQuery.refetch()} />
      )}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <InfoCard icon={Files} label="Total Active Cases (All Cities)" count={summary.totalActiveCases} />
          <InfoCard icon={Inbox} label="Unassigned Cases (Platform-Wide)" count={summary.unassignedCases} />
          <InfoCard icon={UsersIcon} label="Active Volunteers" count={summary.activeVolunteers} />
          <InfoCard icon={Files} label="Total Users Registered" count={totalUsers} />
        </div>
      )}

      <div className="mb-6">
        <SectionHeader title="System Bottlenecks & Alerts" />
        {(bottlenecksQuery.isLoading || urgentAlertsQuery.isLoading) && <SkeletonList rows={2} label="Loading system bottlenecks" />}
        {(bottlenecksQuery.isError || urgentAlertsQuery.isError) && (
          <Alert variant="danger" title="Couldn't load system bottlenecks" onRetry={() => { bottlenecksQuery.refetch(); urgentAlertsQuery.refetch(); }} />
        )}
        {!bottlenecksQuery.isLoading &&
          !urgentAlertsQuery.isLoading &&
          bottlenecks.length === 0 &&
          urgentAlerts.length === 0 && (
            <Card compact>
              <div className="flex items-center gap-2 text-sm text-content-secondary">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                All system operations and city queues are running smoothly.
              </div>
            </Card>
          )}
        {(bottlenecks.length > 0 || urgentAlerts.length > 0) && (
          <div className="space-y-2">
            {bottlenecks.map((b) => (
              <Card key={b.city} compact className="border-l-4 border-danger-solid">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-danger-fg shrink-0" aria-hidden="true" />
                    <p className="text-sm font-medium text-content-primary truncate">{b.city} is at capacity</p>
                  </div>
                  <span className="text-xs text-content-secondary tabular-nums shrink-0">
                    {b.assignedCases} / {b.capacity} ({b.utilisation}%)
                  </span>
                </div>
              </Card>
            ))}
            {urgentAlerts.map((c) => (
              <Link key={c.id} to={`/cases/${c.id}`}>
                <Card interactive compact className="border-l-4 border-danger-solid">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-danger-fg shrink-0" aria-hidden="true" />
                      <p className="text-sm font-medium text-content-primary truncate">{c.title}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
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
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  if (!user) return null;

  if (user.role === Role.ADMIN) return <AdminDashboard />;
  if (user.role === Role.VOLUNTEER) return <VolunteerDashboard />;
  if (user.role === Role.SUPERVISOR) return <SupervisorDashboard />;
  return <CitizenDashboard />;
}
