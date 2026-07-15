import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { UpcomingVolunteerAppointment } from '@/types';

export interface VolunteerCalendarWidgetProps {
  appointments: UpcomingVolunteerAppointment[];
}

export function VolunteerCalendarWidget({ appointments }: VolunteerCalendarWidgetProps) {
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => new Date());

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month));
    const end = endOfWeek(endOfMonth(month));
    return eachDayOfInterval({ start, end });
  }, [month]);

  const appointmentsByDay = useMemo(() => {
    const map = new Map<string, UpcomingVolunteerAppointment[]>();
    for (const appt of appointments) {
      const key = format(new Date(appt.startsAt), 'yyyy-MM-dd');
      const existing = map.get(key) ?? [];
      existing.push(appt);
      map.set(key, existing);
    }
    return map;
  }, [appointments]);

  function handleDayClick(day: Date) {
    const key = format(day, 'yyyy-MM-dd');
    const dayAppointments = appointmentsByDay.get(key);
    if (!dayAppointments || dayAppointments.length === 0) return;
    navigate(`/cases/${dayAppointments[0].caseId}?tab=appointments`);
  }

  return (
    <Card compact>
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth((m) => subMonths(m, 1))}
          className="p-1 rounded-md hover:bg-surface-hover"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <p className="text-sm font-medium text-content-primary">{format(month, 'MMMM yyyy')}</p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth((m) => addMonths(m, 1))}
          className="p-1 rounded-md hover:bg-surface-hover"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-content-secondary mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, index) => (
          <div key={index} className="py-1">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const hasAppointment = appointmentsByDay.has(key);
          const inMonth = isSameMonth(day, month);
          const today = isToday(day);

          return (
            <button
              key={key}
              type="button"
              onClick={() => handleDayClick(day)}
              disabled={!hasAppointment}
              aria-label={format(day, 'MMMM d, yyyy') + (hasAppointment ? ' — has appointment' : '')}
              className={cn(
                'relative aspect-square flex items-center justify-center text-xs rounded-md',
                !inMonth && 'text-content-secondary/40',
                inMonth && !today && 'text-content-body',
                today && 'bg-brand-primary-subtle text-brand-primary font-semibold',
                hasAppointment && 'hover:bg-surface-hover cursor-pointer',
                !hasAppointment && 'cursor-default',
              )}
            >
              {day.getDate()}
              {hasAppointment && (
                <span className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-brand-primary" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
