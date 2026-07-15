import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { Sparkles, TrendingUp } from 'lucide-react';
import {
  Skeleton,
  Alert,
  StatusBadge,
  UrgencyBadge,
  UserChip,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Button,
  Card,
  Modal,
  Select,
  Textarea,
  toast,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import NotFoundPage from '@/features/auth/NotFoundPage';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { getSocket } from '@/socket';
import { subscribeToCase, unsubscribeFromCase } from '@/socket/handlers';
import { Role } from '@/types';
import { useUsersList } from '@/features/users/hooks/useUsers';
import {
  useCase,
  useClaimCase,
  useReleaseCase,
  useTransitionCase,
  useAssignCase,
  useSubmitOutcome,
  useOutcomePrediction,
} from './hooks/useCases';

import { TimelineTab } from './components/TimelineTab';
import { MessagesTab } from './components/MessagesTab';
import { DocumentsTab } from './components/DocumentsTab';
import { AppointmentsTab } from './components/AppointmentsTab';
import { LettersTab } from './components/LettersTab';

const DOMAIN_OPTIONS = [
  { value: 'family', label: 'Family' },
  { value: 'tenancy', label: 'Tenancy' },
  { value: 'employment', label: 'Employment' },
  { value: 'immigration', label: 'Immigration' },
  { value: 'other', label: 'Other' },
];

const URGENCY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const OUTCOME_OPTIONS = [
  { value: 'favourable', label: 'Favourable' },
  { value: 'unfavourable', label: 'Unfavourable' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

const TABS = [
  { value: 'timeline', label: 'Timeline' },
  { value: 'messages', label: 'Messages' },
  { value: 'documents', label: 'Documents' },
  { value: 'appointments', label: 'Appointments' },
  { value: 'letters', label: 'Letters' },
] as const;

const LIKELIHOOD_STYLES: Record<'low' | 'medium' | 'high', string> = {
  low: 'bg-danger-bg text-danger-fg',
  medium: 'bg-warning-bg text-warning-fg',
  high: 'bg-success-bg text-success-fg',
};

export default function CaseWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const aiFallbackCaseIds = useUiStore((state) => state.aiFallbackCaseIds);
  const setActiveCaseId = useUiStore((state) => state.setActiveCaseId);

  const { data: caseData, isLoading, isError, error, refetch } = useCase(id);
  const claimCase = useClaimCase(id ?? '');
  const releaseCase = useReleaseCase(id ?? '');
  const transitionCase = useTransitionCase(id ?? '');
  const assignCase = useAssignCase(id ?? '');
  const submitOutcome = useSubmitOutcome(id ?? '');
  const volunteersQuery = useUsersList();
  const canSeePrediction = user?.role === Role.VOLUNTEER || user?.role === Role.SUPERVISOR;
  const outcomePrediction = useOutcomePrediction(id, canSeePrediction);
  const volunteerOptions = (volunteersQuery.data?.items ?? [])
    .filter((u) => u.role === 'volunteer')
    .map((v) => ({ value: v.id, label: v.name }));

  const [triageModalOpen, setTriageModalOpen] = useState(false);
  const [triageDomain, setTriageDomain] = useState('');
  const [triageUrgency, setTriageUrgency] = useState('');

  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [reassignVolunteerId, setReassignVolunteerId] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);
  const [outcomeValue, setOutcomeValue] = useState('');
  const [outcomeNotes, setOutcomeNotes] = useState('');

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const activeTab = searchParams.get('tab') ?? 'timeline';
  const highlightMessageId = searchParams.get('highlight');
  const highlightVolunteer = searchParams.get('highlightVolunteer') === '1';
  const fromQueueNotification = searchParams.get('fromQueueNotification') === '1';

  useEffect(() => {
    if (!id) return;
    setActiveCaseId(id);
    const socket = getSocket();
    if (socket) subscribeToCase(socket, id);
    return () => {
      setActiveCaseId(null);
      if (socket) unsubscribeFromCase(socket, id);
    };
  }, [id, setActiveCaseId]);

  // A `volunteer_queue_case` notification can go stale between when it fired
  // and when it's clicked — another volunteer may have already claimed the
  // case. This is a navigation-time check (no claim was attempted here),
  // distinct from the claim mutation's own race-condition error handling.
  useEffect(() => {
    if (!fromQueueNotification || !caseData) return;
    if (caseData.status !== 'TRIAGED') {
      toast.error('This case has already been claimed by another advocate.');
      navigate('/citizen-cases', { replace: true });
    }
  }, [fromQueueNotification, caseData, navigate]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const isScopeMiss = isError && (error as { response?: { status?: number } })?.response?.status === 404;
  if (isScopeMiss) return <NotFoundPage />;
  if (isError || !caseData) {
    return <Alert variant="danger" title="Couldn't load this case" onRetry={() => refetch()} />;
  }

  const isCitizen = user?.role === Role.CITIZEN;
  const isVolunteer = user?.role === Role.VOLUNTEER;
  const isSupervisor = user?.role === Role.SUPERVISOR;
  const isAdmin = user?.role === Role.ADMIN;
  const isAssignedVolunteer = isVolunteer && caseData.assignedVolunteerId === user?.id;
  const aiFallbackActive = Boolean(aiFallbackCaseIds[caseData.id]) || caseData.classification?.status === 'fallback';
  const assignedVolunteer = (volunteersQuery.data?.items ?? []).find((v) => v.id === caseData.assignedVolunteerId);

  const renderPrimaryAction = () => {
    const actions: ReactNode[] = [];

    if (isVolunteer && caseData.status === 'TRIAGED') {
      actions.push(
        <Button key="claim" loading={claimCase.isPending} onClick={() => claimCase.mutate()}>
          Claim
        </Button>,
      );
    }
    if (isAssignedVolunteer && ['IN_PROGRESS', 'AWAITING_CITIZEN'].includes(caseData.status)) {
      if (caseData.status === 'IN_PROGRESS') {
        actions.push(
          <Button key="outcome" variant="secondary" onClick={() => setOutcomeModalOpen(true)}>
            Submit outcome
          </Button>,
        );
      }
      actions.push(
        <Button key="release" variant="secondary" loading={releaseCase.isPending} onClick={() => releaseCase.mutate()}>
          Release
        </Button>,
      );
    }
    if (isSupervisor && caseData.status === 'NEW') {
      actions.push(
        <Button key="triage" variant="secondary" onClick={() => setTriageModalOpen(true)}>
          Manually triage
        </Button>,
      );
    }
    if (actions.length === 0) return null;
    return <div className="flex items-center gap-2">{actions}</div>;
  };

  return (
    <div>
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl leading-snug font-semibold text-content-primary mb-2">{caseData.title}</h1>
            {caseData.classification?.rationale && (
              <p className="text-sm text-content-body flex items-start gap-1.5 mb-2 max-w-2xl">
                <Sparkles className="w-4 h-4 text-ai-fg shrink-0 mt-0.5" aria-hidden="true" />
                <span>{caseData.classification.rationale}</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                {caseData.domain ?? 'Not yet triaged'}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                {caseData.city}
              </span>
              <StatusBadge status={caseData.status} />
              <UrgencyBadge urgency={caseData.urgency} />
              {caseData.assignedVolunteerName && (
                <UserChip
                  name={caseData.assignedVolunteerName}
                  className={cn(highlightVolunteer && 'ring-2 ring-brand-primary animate-pulse')}
                />
              )}
            </div>
          </div>
          {renderPrimaryAction()}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr,320px] gap-6">
        <div className="min-w-0">
          {canSeePrediction && (
            <Card compact className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-ai-fg" aria-hidden="true" />
                <h3 className="text-xs uppercase tracking-wide font-medium text-content-secondary">AI Outcome Predictor</h3>
              </div>
              {outcomePrediction.isLoading && <Skeleton className="h-12 w-full" />}
              {outcomePrediction.isError && (
                <p className="text-sm text-content-secondary">Couldn't load an outcome estimate for this case.</p>
              )}
              {outcomePrediction.data && (
                <div>
                  <span
                    className={cn(
                      'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize mb-2',
                      LIKELIHOOD_STYLES[outcomePrediction.data.likelihood],
                    )}
                  >
                    {outcomePrediction.data.likelihood} likelihood of a favourable outcome
                  </span>
                  <p className="text-sm text-content-body">{outcomePrediction.data.rationale}</p>
                </div>
              )}
            </Card>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(value) => setSearchParams((prev) => ({ ...Object.fromEntries(prev), tab: value }))}
          >
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="timeline">
              <TimelineTab caseData={caseData} />
            </TabsContent>

            <TabsContent value="messages">
              <MessagesTab
                caseId={caseData.id}
                isClaimed={Boolean(caseData.assignedVolunteerId)}
                highlightMessageId={highlightMessageId}
              />
            </TabsContent>

            <TabsContent value="documents">
              <DocumentsTab
                caseId={caseData.id}
                canUpload
                canDelete={isCitizen && ['NEW', 'TRIAGED'].includes(caseData.status)}
                citizenName={caseData.citizenName}
                assignedVolunteerId={caseData.assignedVolunteerId}
                assignedVolunteerName={caseData.assignedVolunteerName}
              />
            </TabsContent>

            <TabsContent value="appointments">
              <AppointmentsTab
                caseId={caseData.id}
                canBook={isCitizen}
                canConfirm={isAssignedVolunteer}
                volunteerId={caseData.assignedVolunteerId}
                volunteerName={caseData.assignedVolunteerName}
              />
            </TabsContent>

            <TabsContent value="letters">
              <LettersTab caseId={caseData.id} isCitizen={isCitizen} aiFallbackActive={aiFallbackActive} />
            </TabsContent>
          </Tabs>
        </div>

        <aside className="hidden lg:block space-y-4">
          <Card compact>
            <h3 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-3">Case details</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-content-secondary">Created</dt>
                <dd className="text-content-primary">{format(new Date(caseData.createdAt), 'd MMM yyyy')}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-content-secondary">Citizen</dt>
                <dd className="text-content-primary">{caseData.citizenName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-content-secondary">Assigned lawyer</dt>
                <dd className="text-content-primary">{caseData.assignedVolunteerName ?? 'Not yet assigned'}</dd>
              </div>
              {isAdmin && (
                <div className="flex justify-between">
                  <dt className="text-content-secondary">Assigned supervisor</dt>
                  <dd className="text-content-primary">
                    {caseData.supervisorNames && caseData.supervisorNames.length > 0
                      ? caseData.supervisorNames.join(', ')
                      : 'Unassigned'}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-content-secondary">City</dt>
                <dd className="text-content-primary">{caseData.city}</dd>
              </div>
            </dl>
          </Card>

          <Card compact>
            <h3 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-3">Citizen's original note</h3>
            <div className="max-h-96 overflow-y-auto pr-1">
              <p className="text-sm text-content-body whitespace-pre-wrap">{caseData.description}</p>
            </div>
          </Card>

          {isSupervisor && (
            <Card compact>
              <h3 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-3">Supervisor actions</h3>
              {assignedVolunteer && (
                <p className="text-sm text-content-body mb-3">
                  Active cases: {assignedVolunteer.activeCaseCount ?? 0} / {assignedVolunteer.maxActiveCases ?? 5}
                </p>
              )}
              <div className="flex flex-col gap-2">
                <Button variant="secondary" size="sm" onClick={() => setReassignModalOpen(true)}>
                  Reassign Case
                </Button>
              </div>
            </Card>
          )}

          {isAdmin && !['CLOSED'].includes(caseData.status) && (
            <Card compact>
              <h3 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-3">Admin actions</h3>
              {assignedVolunteer && (
                <p className="text-sm text-content-body mb-3">
                  Active cases: {assignedVolunteer.activeCaseCount ?? 0} / {assignedVolunteer.maxActiveCases ?? 5}
                </p>
              )}
              <div className="flex flex-col gap-2">
                <Button variant="secondary" size="sm" onClick={() => setReassignModalOpen(true)}>
                  Force Reassign Case
                </Button>
                <Button variant="danger" size="sm" onClick={() => setCancelModalOpen(true)}>
                  Cancel Case
                </Button>
              </div>
            </Card>
          )}
        </aside>
      </div>

      <Modal
        open={triageModalOpen}
        onOpenChange={setTriageModalOpen}
        title="Manually triage this case"
        description="Set the legal area and urgency so a volunteer can claim it."
        footer={
          <>
            <Button variant="secondary" onClick={() => setTriageModalOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={transitionCase.isPending}
              disabled={!triageDomain || !triageUrgency}
              onClick={() =>
                transitionCase.mutate(
                  { toState: 'TRIAGED', domain: triageDomain, urgency: triageUrgency },
                  { onSuccess: () => setTriageModalOpen(false) },
                )
              }
            >
              Triage
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select label="Legal area" required placeholder="Select a domain" options={DOMAIN_OPTIONS} value={triageDomain} onChange={(event) => setTriageDomain(event.target.value)} />
          <Select label="Urgency" required placeholder="Select urgency" options={URGENCY_OPTIONS} value={triageUrgency} onChange={(event) => setTriageUrgency(event.target.value)} />
        </div>
      </Modal>

      <Modal
        open={reassignModalOpen}
        onOpenChange={setReassignModalOpen}
        title={caseData.assignedVolunteerId ? 'Reassign this case' : 'Assign this case'}
        description={caseData.assignedVolunteerId ? 'A reason is required when reassigning an already-assigned case.' : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReassignModalOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={assignCase.isPending}
              disabled={!reassignVolunteerId || (Boolean(caseData.assignedVolunteerId) && !reassignReason)}
              onClick={() =>
                assignCase.mutate(
                  { volunteerId: reassignVolunteerId, reason: reassignReason || undefined },
                  { onSuccess: () => setReassignModalOpen(false) },
                )
              }
            >
              {caseData.assignedVolunteerId ? 'Reassign' : 'Assign'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Volunteer"
            required
            placeholder="Select a volunteer"
            options={volunteerOptions}
            value={reassignVolunteerId}
            onChange={(event) => setReassignVolunteerId(event.target.value)}
          />
          {caseData.assignedVolunteerId && (
            <Textarea
              label="Reason"
              required
              rows={3}
              value={reassignReason}
              onChange={(event) => setReassignReason(event.target.value)}
            />
          )}
        </div>
      </Modal>

      <Modal
        open={outcomeModalOpen}
        onOpenChange={setOutcomeModalOpen}
        title="Submit outcome"
        description="This resolves the case immediately — make sure the details below are final."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOutcomeModalOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={submitOutcome.isPending}
              disabled={!outcomeValue || outcomeNotes.length === 0}
              onClick={() =>
                submitOutcome.mutate(
                  { outcome: outcomeValue as 'favourable' | 'unfavourable' | 'withdrawn', notes: outcomeNotes },
                  { onSuccess: () => setOutcomeModalOpen(false) },
                )
              }
            >
              Submit
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select label="Outcome" required placeholder="Select an outcome" options={OUTCOME_OPTIONS} value={outcomeValue} onChange={(event) => setOutcomeValue(event.target.value)} />
          <Textarea label="Notes" required rows={4} value={outcomeNotes} onChange={(event) => setOutcomeNotes(event.target.value)} />
        </div>
      </Modal>

      <Modal
        open={cancelModalOpen}
        onOpenChange={setCancelModalOpen}
        title="Cancel this case"
        description="This closes the case immediately. A reason is required."
        disableEscapeAndOverlayClose
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelModalOpen(false)}>
              Back
            </Button>
            <Button
              variant="danger"
              loading={transitionCase.isPending}
              disabled={!cancelReason}
              onClick={() =>
                transitionCase.mutate(
                  { toState: 'CLOSED', reason: cancelReason },
                  {
                    onSuccess: () => {
                      setCancelModalOpen(false);
                      setCancelReason('');
                    },
                  },
                )
              }
            >
              Cancel Case
            </Button>
          </>
        }
      >
        <Textarea label="Reason" required rows={4} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
      </Modal>
    </div>
  );
}
