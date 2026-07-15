import { LetterStatus } from '../enums';

// contentJson holds the six letter sections (architecture §5.6/§6.4); kept loose here
// since the exact section keys are authored later in the AI/letters chunk.
export interface AdvisoryLetterDto {
  id: string;
  caseId: string;
  volunteerId: string;
  aiGenerated: boolean;
  status: LetterStatus;
  content: Record<string, string>;
  approvedAt: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}
