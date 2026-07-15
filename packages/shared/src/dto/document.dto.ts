import { DocType, ExtractionStatus } from '../enums';

export interface DocumentAiSummaryDto {
  summaryBullets: string[];
  deadlines: Array<{ date: string; description: string }>;
  urgentActionRequired: boolean;
  confidence: number;
}

export interface DocumentDto {
  id: string;
  caseId: string;
  uploaderUserId: string;
  filenameOriginal: string;
  mimeType: string;
  sizeBytes: number;
  docType: DocType;
  extractionStatus: ExtractionStatus;
  aiSummary: DocumentAiSummaryDto | null;
  createdAt: string;
}
