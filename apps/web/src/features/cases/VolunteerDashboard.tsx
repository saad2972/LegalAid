import { Link } from 'react-router-dom';
import { Inbox, Loader, CalendarClock, CheckCircle2 } from 'lucide-react';
import { PageHeader, SectionHeader, Card, Button, StatusBadge, UrgencyBadge, EmptyState, SkeletonList, Alert } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useCasesList, useClaimCase } from './hooks/useCases';
import { useClaimErrorHandler } from './utils/claimErrorHandling';
import { useMyUpcomingAppointments } from '@/features/appointments/hooks/useAppointments';
import { VolunteerCalendarWidget } from './components/VolunteerCalendarWidget';
import { QuickLinksCard } from './components/QuickLinksCard';
import type { UpcomingVolunteerAppointment } from '@/types';

function MetricCard({ icon: Icon, label, count }: { icon: typeof Inbox; label: string; count: number }) {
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

function QueueRow({ caseId, title, description }: { caseId: string; title: string; description: string }) {
  const claimCase = useClaimCase(caseId);
  const handleClaimError = useClaimErrorHandler();

  return (
    <Card compact>
      <div className="flex items-center justify-between gap-3">
        <Link to={`/cases/${caseId}`} className="min-w-0 flex-1">
          <p className="text-sm font-medium text-content-primary truncate">{title}</p>
          <p className="text-xs text-content-secondary truncate mt-0.5">{description.slice(0, 120)}</p>
        </Link>
        <Button
          size="sm"
          loading={claimCase.isPending}
          onClick={() => claimCase.mutate(undefined, { onError: handleClaimError })}
        >
          Claim Case
        </Button>
      </div>
    </Card>
  );
}

export default function VolunteerDashboard() {
  const user = useAuthStore((state) => state.user);

  const queueQuery = useCasesList({ view: 'queue', pageSize: 5 });
  const activeQuery = useCasesList({ view: 'mine', pageSize: 1 });
  const resolvedQuery = useCasesList({ view: 'mine', status: 'RESOLVED', pageSize: 1 });
  const closedQuery = useCasesList({ view: 'mine', status: 'CLOSED', pageSize: 1 });
  const activeListQuery = useCasesList({ view: 'mine' });
  const appointmentsQuery = useMyUpcomingAppointments();

  const queueCases = queueQuery.data?.items ?? [];
  const activeCases = (activeListQuery.data?.items ?? []).filter((c) =>
    ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_CITIZEN'].includes(c.status),
  );
  const topActiveCases = activeCases.slice(0, 3);
  const appointments = (appointmentsQuery.data ?? []) as UpcomingVolunteerAppointment[];

  const resolvedTotal = (resolvedQuery.data?.total ?? 0) + (closedQuery.data?.total ?? 0);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={`${activeCases.length} of ${user?.maxActiveCases ?? '—'} active cases`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard icon={Inbox} label={`Available in ${user?.assignedCity ?? 'your city'}`} count={queueQuery.data?.total ?? 0} />
        <MetricCard icon={Loader} label="My Active Cases" count={activeCases.length} />
        <MetricCard icon={CalendarClock} label="Pending Appointments" count={appointments.length} />
        <MetricCard icon={CheckCircle2} label="Resolved Cases" count={resolvedTotal} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[7fr,3fr] gap-6">
        <div className="space-y-6">
          <div>
            <SectionHeader title="My Active Cases" actions={<Link to="/cases" className="text-sm font-medium text-content-link hover:underline">See All</Link>} />
            {activeListQuery.isLoading && <SkeletonList rows={3} label="Loading your active cases" />}
            {activeListQuery.isError && (
              <Alert variant="danger" title="Couldn't load your cases" onRetry={() => activeListQuery.refetch()} />
            )}
            {!activeListQuery.isLoading && !activeListQuery.isError && topActiveCases.length === 0 && (
              <EmptyState icon={Inbox} title="No active cases yet." description="Claim one from the queue below to get started." />
            )}
            {!activeListQuery.isLoading && topActiveCases.length > 0 && (
              <div className="space-y-3">
                {topActiveCases.map((c) => (
                  <Link key={c.id} to={`/cases/${c.id}`}>
                    <Card interactive compact>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-content-primary truncate">{c.title}</p>
                          {c.classification?.rationale && (
                            <p className="text-xs text-content-secondary truncate mt-0.5">{c.classification.rationale}</p>
                          )}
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

          <div>
            <SectionHeader title={`New Cases in ${user?.assignedCity ?? 'your city'}`} />
            {queueQuery.isLoading && <SkeletonList rows={4} label="Loading claim queue" />}
            {queueQuery.isError && (
              <Alert variant="danger" title="Couldn't load the claim queue" onRetry={() => queueQuery.refetch()} />
            )}
            {!queueQuery.isLoading && !queueQuery.isError && queueCases.length === 0 && (
              <EmptyState icon={Inbox} title="No cases waiting in your city right now." />
            )}
            {!queueQuery.isLoading && queueCases.length > 0 && (
              <div className="space-y-3">
                {queueCases.map((c) => (
                  <QueueRow key={c.id} caseId={c.id} title={c.title} description={c.description} />
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-6">
          <VolunteerCalendarWidget appointments={appointments} />
          <QuickLinksCard />
        </aside>
      </div>
    </div>
  );
}
