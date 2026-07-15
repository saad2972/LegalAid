import { apiClient } from '@/api/client';
import type { CaseDocument, DocumentType } from '@/types';

// Backend's list handler (documents.controller.ts -> listForCase) returns a
// raw DocumentDto[] — not wrapped in an { items } envelope.
export function listDocuments(caseId: string): Promise<CaseDocument[]> {
  return apiClient.get<CaseDocument[]>(`/cases/${caseId}/documents`).then((res) => res.data);
}

export interface UploadDocumentParams {
  caseId: string;
  file: File;
  docType: DocumentType;
  onProgress?: (percent: number) => void;
}

export function uploadDocument({ caseId, file, docType, onProgress }: UploadDocumentParams): Promise<CaseDocument> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('docType', docType);

  return apiClient
    .post<CaseDocument>(`/cases/${caseId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    })
    .then((res) => res.data);
}

// The backend's download route (documents.controller.ts) streams raw file
// bytes with a file Content-Type header — it does NOT return { url }. The
// route also sits behind the global JwtAuthGuard, which reads the bearer
// token from the Authorization header (see api/client.ts) rather than a
// cookie, so a bare `window.open`/anchor navigation can't authenticate.
// We fetch the bytes through the authenticated axios client as a blob and
// let the caller turn that into an object URL instead.
export function downloadDocument(documentId: string): Promise<Blob> {
  return apiClient
    .get<Blob>(`/documents/${documentId}/download`, { responseType: 'blob' })
    .then((res) => res.data);
}

export function deleteDocument(documentId: string): Promise<void> {
  return apiClient.delete(`/documents/${documentId}`).then(() => undefined);
}
