import { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Clock, Trash2, CalendarClock } from 'lucide-react';
import { PageHeader, SectionHeader, Card, Button, Modal, Select, Input, SkeletonList, Alert, EmptyState, IconButton } from '@/components/ui';
import { useAvailability, useCreateAvailability, useDeleteAvailability } from './hooks/useAvailability';
import { useMyUpcomingAppointments } from '@/features/appointments/hooks/useAppointments';
import type { UpcomingVolunteerAppointment } from '@/types';

const WEEKDAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const WEEKDAY_OPTIONS = WEEKDAY_LABELS.map((label, value) => ({ value: String(value), label }));

function toTimeInputValue(isoOrTime: string): string {
  // Backend stores start/end as a Date on a fixed 2000-01-01 anchor; extract HH:MM.
  const match = isoOrTime.match(/T?(\d{2}:\d{2})/);
  return match ? match[1] : '';
}

export default function AvailabilityPage() {
  const { data, isLoading, isError, refetch } = useAvailability();
  const createAvailability = useCreateAvailability();
  const deleteAvailability = useDeleteAvailability();
  const appointmentsQuery = useMyUpcomingAppointments();

  const [modalOpen, setModalOpen] = useState(false);
  const [weekday, setWeekday] = useState('1');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  const slots = [...(data ?? [])].sort((a, b) => a.weekday - b.weekday);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const appointments = (appointmentsQuery.data ?? []) as UpcomingVolunteerAppointment[];

  function handleCreate() {
    createAvailability.mutate(
      {
        weekday: Number(weekday),
        startTime: `${startTime}:00`,
        endTime: `${endTime}:00`,
        timezone,
      },
      { onSuccess: () => setModalOpen(false) },
    );
  }

  return (
    <div>
      <PageHeader
        title="My Availability"
        description="Set your weekly available hours so citizens can book appointments with you."
        actions={<Button onClick={() => setModalOpen(true)}>Add availability</Button>}
      />

      {isLoading && <SkeletonList rows={3} label="Loading availability" />}
      {isError && <Alert variant="danger" title="Couldn't load your availability" onRetry={() => refetch()} />}

      {!isLoading && !isError && slots.length === 0 && (
        <EmptyState icon={Clock} title="No availability set yet" description="Add a weekly slot to start accepting appointments." />
      )}

      {!isLoading && slots.length > 0 && (
        <div className="space-y-3">
          {slots.map((slot) => (
            <Card key={slot.id} compact>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-content-primary">{WEEKDAY_LABELS[slot.weekday]}</p>
                  <p className="text-xs text-content-secondary mt-0.5">
                    {toTimeInputValue(slot.startTime)} – {toTimeInputValue(slot.endTime)} ({slot.timezone})
                  </p>
                </div>
                <IconButton
                  size="sm"
                  aria-label={`Delete ${WEEKDAY_LABELS[slot.weekday]} availability`}
                  onClick={() => deleteAvailability.mutate(slot.id)}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </IconButton>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-10">
        <SectionHeader title="Upcoming Appointments" description="All your booked meetings across active cases, soonest first." />
        {appointmentsQuery.isLoading && <SkeletonList rows={3} label="Loading appointments" />}
        {appointmentsQuery.isError && (
          <Alert variant="danger" title="Couldn't load appointments" onRetry={() => appointmentsQuery.refetch()} />
        )}
        {!appointmentsQuery.isLoading && !appointmentsQuery.isError && appointments.length === 0 && (
          <EmptyState icon={CalendarClock} title="No upcoming appointments" />
        )}
        {!appointmentsQuery.isLoading && appointments.length > 0 && (
          <div className="space-y-3">
            {appointments.map((appt) => (
              <Card key={appt.id} compact>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-content-primary truncate">
                      {appt.citizenName ?? 'Citizen'} · {appt.caseTitle}
                    </p>
                    <p className="text-xs text-content-secondary mt-0.5">
                      {format(new Date(appt.startsAt), 'd MMM yyyy · h:mm a')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-content-secondary capitalize">{appt.status}</span>
                    <Link
                      to={`/cases/${appt.caseId}?tab=appointments`}
                      className="text-sm font-medium text-content-link hover:underline whitespace-nowrap"
                    >
                      View case
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add availability"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={createAvailability.isPending} onClick={handleCreate}>
              Add
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select label="Day of week" options={WEEKDAY_OPTIONS} value={weekday} onChange={(event) => setWeekday(event.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Start time" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
            <Input label="End time" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
