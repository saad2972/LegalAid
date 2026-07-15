import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as documentsApi from '../api/documents';

export function useDocuments(caseId: string) {
  return useQuery({
    queryKey: queryKeys.documents(caseId),
    queryFn: () => documentsApi.listDocuments(caseId),
  });
}

export function useUploadDocument(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: Omit<documentsApi.UploadDocumentParams, 'caseId'>) =>
      documentsApi.uploadDocument({ caseId, ...params }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents(caseId) });
    },
  });
}

export interface DownloadDocumentParams {
  documentId: string;
  // The backend response has no filename in its JSON body (it's raw bytes,
  // with the filename only in the Content-Disposition header) — we already
  // know it client-side from the document row, so pass it through instead
  // of parsing response headers.
  filename: string;
}

export function useDownloadDocument() {
  return useMutation({
    mutationFn: ({ documentId }: DownloadDocumentParams) => documentsApi.downloadDocument(documentId),
    onSuccess: (blob, { filename }) => {
      const objectUrl = window.URL.createObjectURL(blob);
      const anchor = window.document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      window.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(objectUrl);
    },
  });
}

export function useDeleteDocument(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: documentsApi.deleteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents(caseId) });
    },
  });
}
