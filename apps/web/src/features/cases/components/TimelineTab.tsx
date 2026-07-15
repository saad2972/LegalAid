import { Timeline } from '@/components/ui';
import { formatTimestamp } from '@/utils/dates';
import type { Case } from '@/types';

export interface TimelineTabProps {
  caseData: Case;
}

export function TimelineTab({ caseData }: TimelineTabProps) {
  const entries = caseData.stateHistory.map((entry) => ({
    id: entry.id,
    status: entry.status,
    actorName: entry.actorName,
    timestamp: formatTimestamp(entry.timestamp),
    description: entry.reason ?? `Case moved to ${entry.status}`,
  }));

  return <Timeline entries={entries} />;
}
