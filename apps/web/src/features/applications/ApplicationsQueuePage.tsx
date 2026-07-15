import { useMemo, useState } from 'react';
import { FileCheck } from 'lucide-react';
import { format } from 'date-fns';
import { PageHeader, EmptyState, SkeletonList, Alert, Button, Modal, Select } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useSupervisorCityLabel } from '@/lib/useSupervisorCityLabel';
import { Role } from '@/types';
import type { VolunteerApplication } from '@/types';
import { useApplicationsList, useApproveApplication, useRejectApplication } from './hooks/useApplications';

type PendingAction = { application: VolunteerApplication; kind: 'approve' | 'reject' };
type SortOption = 'date-desc' | 'date-asc' | 'domain';

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'date-desc', label: 'Registration Date (newest)' },
  { value: 'date-asc', label: 'Registration Date (oldest)' },
  { value: 'domain', label: 'Legal Domain' },
];

function sortApplications(applications: VolunteerApplication[], sort: SortOption): VolunteerApplication[] {
  const sorted = [...applications];
  if (sort === 'date-asc') {
    sorted.sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());
  } else if (sort === 'domain') {
    sorted.sort((a, b) => (a.primaryDomain ?? '').localeCompare(b.primaryDomain ?? ''));
  } else {
    sorted.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }
  return sorted;
}

export default function ApplicationsQueuePage() {
  const { data, isLoading, isError, refetch } = useApplicationsList();
  const approveApplication = useApproveApplication();
  const rejectApplication = useRejectApplication();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [sort, setSort] = useState<SortOption>('date-desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchApproving, setBatchApproving] = useState(false);

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === Role.ADMIN;
  const supervisorCityLabel = useSupervisorCityLabel();

  const applications = useMemo(
    () => sortApplications((data?.items ?? []).filter((a) => a.status === 'pending'), sort),
    [data, sort],
  );

  function handleConfirm() {
    if (!pendingAction) return;
    const mutation = pendingAction.kind === 'approve' ? approveApplication : rejectApplication;
    mutation.mutate(pendingAction.application.id, { onSuccess: () => setPendingAction(null) });
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleApproveSelected() {
    setBatchApproving(true);
    try {
      for (const id of selectedIds) {
        await approveApplication.mutateAsync(id);
      }
      setSelectedIds(new Set());
    } finally {
      setBatchApproving(false);
    }
  }

  const description = isAdmin
    ? 'Pending registration approvals for all cities'
    : `Pending registration approvals for ${supervisorCityLabel}`;

  return (
    <div>
      <PageHeader
        title="Applications"
        description={description}
        actions={
          <>
            <Select
              aria-label="Sort applications"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
              options={SORT_OPTIONS}
              className="w-56"
            />
            <Button
              variant="primary"
              className="bg-black hover:bg-slate-800 active:bg-slate-900"
              disabled={selectedIds.size === 0}
              loading={batchApproving}
              onClick={handleApproveSelected}
            >
              Approve All Selected
            </Button>
          </>
        }
      />

      {isLoading && <SkeletonList rows={4} label="Loading applications" />}
      {isError && <Alert variant="danger" title="Couldn't load applications" onRetry={() => refetch()} />}
      {!isLoading && !isError && applications.length === 0 && (
        <EmptyState icon={FileCheck} title="No pending volunteer applications for your city." />
      )}

      {!isLoading && applications.length > 0 && (
        <div className="overflow-x-auto border border-border rounded-xl bg-surface-raised">
          <table className="w-full text-sm">
            <caption className="sr-only">Pending volunteer applications</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-3 w-10">
                  <span className="sr-only">Select</span>
                </th>
                <th scope="col" className="text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-left">Name</th>
                <th scope="col" className="text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-left">Email</th>
                <th scope="col" className="text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-left">Bar/License Number</th>
                <th scope="col" className="text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-left">Legal Area</th>
                <th scope="col" className="text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-left">Submitted</th>
                <th scope="col" className="text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id} className="border-b border-border last:border-0 hover:bg-surface-hover transition-colors duration-fast">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${application.fullName}`}
                      checked={selectedIds.has(application.id)}
                      onChange={() => toggleSelected(application.id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium text-content-primary">{application.fullName}</td>
                  <td className="px-4 py-3 text-content-body">{application.email}</td>
                  <td className="px-4 py-3 font-mono text-content-body">{application.barLicenseNumber}</td>
                  <td className="px-4 py-3 text-content-body capitalize">{application.primaryDomain ?? '—'}</td>
                  <td className="px-4 py-3 text-content-secondary">{format(new Date(application.submittedAt), 'MMM d, yyyy')}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={`Approve application from ${application.fullName}`}
                        onClick={() => setPendingAction({ application, kind: 'approve' })}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`Reject application from ${application.fullName}`}
                        onClick={() => setPendingAction({ application, kind: 'reject' })}
                      >
                        Reject
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={pendingAction !== null}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={pendingAction?.kind === 'approve' ? 'Approve application?' : 'Reject application?'}
        description={
          pendingAction
            ? `${pendingAction.application.fullName} (${pendingAction.application.email})`
            : undefined
        }
        disableEscapeAndOverlayClose
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
            <Button
              variant={pendingAction?.kind === 'reject' ? 'danger' : 'primary'}
              loading={approveApplication.isPending || rejectApplication.isPending}
              onClick={handleConfirm}
            >
              {pendingAction?.kind === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-content-body">
          {pendingAction?.kind === 'approve'
            ? 'This will activate a volunteer account for this applicant.'
            : 'This will decline the application. The applicant will need to re-apply if they want to be reconsidered.'}
        </p>
      </Modal>
    </div>
  );
}
