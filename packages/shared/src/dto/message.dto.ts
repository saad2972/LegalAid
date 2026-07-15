export interface MessageDto {
  id: string;
  caseId: string;
  authorUserId: string;
  authorName: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}
