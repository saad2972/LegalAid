import { useState } from 'react';
import type { FormEvent } from 'react';
import { format } from 'date-fns';
import { Calendar } from 'lucide-react';
import { SkeletonList, Alert, EmptyState, Card, Button, Modal, Input } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';
import { useAppointments, useCreateAppointment, useUpdateAppointment, useCancelAppointment } from '@/features/appointments/hooks/useAppointments';
import type { Appointment } from '@/types';

const STATUS_LABEL: Record<Appointment['status'], string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

const STATUS_CLASS: Record<Appointment['status'], string> = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-success-bg text-success-fg',
  cancelled: 'bg-slate-200 text-slate-700',
  completed: 'bg-slate-100 text-slate-700',
};

function AppointmentStatusBadge({ status }: { status: Appointment['status'] }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export interface AppointmentsTabProps {
  caseId: string;
  canBook: boolean;
  canConfirm: boolean;
  // The backend's AppointmentDto has no display name for the other party —
  // only volunteerId/citizenId. volunteerId is required to book (it's the
  // case's already-assigned volunteer); volunteerName is used purely for
  // display, derived from case-level data the page already has.
  volunteerId?: string;
  volunteerName?: string;
}

export function AppointmentsTab({ caseId, canBook, canConfirm, volunteerId, volunteerName }: AppointmentsTabProps) {
  const { data, isLoading, isError, refetch } = useAppointments(caseId);
  const createAppointment = useCreateAppointment(caseId);
  const updateAppointment = useUpdateAppointment(caseId);
  const cancelAppointment = useCancelAppointment(caseId);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [startsAt, setStartsAt] = useState('');
  const [duration, setDuration] = useState(30);

  const errorEnvelope = getErrorEnvelope(createAppointment.error);
  const isSlotConflict = errorEnvelope?.code === 'SLOT_CONFLICT';

  if (isLoading) return <SkeletonList rows={3} label="Loading appointments" />;
  if (isError) return <Alert variant="danger" title="Couldn't load appointments" onRetry={() => refetch()} />;

  const appointments = data ?? [];
  const now = Date.now();
  const upcoming = appointments.filter((a) => new Date(a.startsAt).getTime() >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = appointments.filter((a) => new Date(a.startsAt).getTime() < now).sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  function handleBookSubmit(event: FormEvent) {
    event.preventDefault();
    if (!volunteerId) return;
    createAppointment.mutate(
      { volunteerId, startsAt, durationMinutes: duration },
      { onSuccess: () => setBookModalOpen(false) },
    );
  }

  function renderRow(appointment: Appointment) {
    return (
      <Card key={appointment.id} compact>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-content-primary tabular-nums">
              {format(new Date(appointment.startsAt), 'd MMM yyyy · h:mm a')}
            </p>
            <p className="text-xs text-content-secondary mt-0.5">
              {appointment.durationMinutes} min · {volunteerName ?? 'Volunteer'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AppointmentStatusBadge status={appointment.status} />
            {canConfirm && appointment.status === 'pending' && (
              <Button size="sm" variant="secondary" onClick={() => updateAppointment.mutate({ id: appointment.id, status: 'confirmed' })}>
                Confirm
              </Button>
            )}
            {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
              <Button size="sm" variant="ghost" onClick={() => cancelAppointment.mutate(appointment.id)}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-content-primary">Appointments</h3>
        {canBook && (
          <Button disabled={!volunteerId} onClick={() => setBookModalOpen(true)}>
            Book appointment
          </Button>
        )}
      </div>

      {appointments.length === 0 ? (
        <EmptyState icon={Calendar} title="No appointments yet" />
      ) : (
        <div className="space-y-4">
          {upcoming.length > 0 && <div className="space-y-2">{upcoming.map(renderRow)}</div>}
          {past.length > 0 && (
            <details className="pt-2">
              <summary className="text-sm font-medium text-content-secondary cursor-pointer">Past appointments</summary>
              <div className="space-y-2 mt-2">{past.map(renderRow)}</div>
            </details>
          )}
        </div>
      )}

      <Modal
        open={bookModalOpen}
        onOpenChange={setBookModalOpen}
        title="Book appointment"
        footer={
          <>
            <Button variant="secondary" onClick={() => setBookModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBookSubmit} loading={createAppointment.isPending} disabled={!volunteerId}>
              Book
            </Button>
          </>
        }
      >
        <form onSubmit={handleBookSubmit} className="space-y-4" aria-live="polite">
          {isSlotConflict && (
            <Alert variant="danger" title="This slot is no longer available — please pick another." />
          )}
          <Input
            label="Date and time"
            type="datetime-local"
            required
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
          />
          <Input
            label="Duration (minutes)"
            type="number"
            min={15}
            step={15}
            required
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
          />
        </form>
      </Modal>
    </div>
  );
}
