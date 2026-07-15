import { ActorType, CaseStatus } from '../enums';

// Append-only audit trail row — read-only from the frontend's perspective.
export interface CaseStateHistoryDto {
  id: string;
  caseId: string;
  fromState: CaseStatus | null;
  toState: CaseStatus;
  actorUserId: string | null;
  actorType: ActorType;
  reason: string | null;
  occurredAt: string;
}
