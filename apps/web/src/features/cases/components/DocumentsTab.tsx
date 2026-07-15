import { useState } from 'react';
import { FileText, Sparkles, Loader2, CheckCircle2, AlertCircle, AlertTriangle, Download, Trash2 } from 'lucide-react';
import { getDisplayTimestamp } from '@/utils/dates';
import {
  FileUploadZone,
  SkeletonList,
  Alert,
  EmptyState,
  Card,
  IconButton,
} from '@/components/ui';
import { useDocuments, useUploadDocument, useDownloadDocument, useDeleteDocument } from '@/features/documents/hooks/useDocuments';
import type { CaseDocument, ExtractionStatus } from '@/types';

// The backend's DocumentDto only carries `uploaderUserId`, not a display
// name — derive one from the case-level identities already known to the
// page (the only two people who can ever see/upload on a case).
function getUploaderLabel(
  uploaderUserId: string,
  citizenName: string,
  assignedVolunteerId?: string,
  assignedVolunteerName?: string,
): string {
  if (assignedVolunteerId && uploaderUserId === assignedVolunteerId) {
    return assignedVolunteerName ?? 'Volunteer';
  }
  return citizenName;
}

const EXTRACTION_LABEL: Record<ExtractionStatus, string> = {
  pending: 'Processing…',
  success: 'Processed',
  failed: 'Manual review required',
};

function ExtractionBadge({ status }: { status: ExtractionStatus }) {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
        {EXTRACTION_LABEL.pending}
      </span>
    );
  }
  if (status === 'success') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-success-bg text-success-fg">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        {EXTRACTION_LABEL.success}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-warning-bg text-warning-fg">
      <AlertCircle className="w-3 h-3" aria-hidden="true" />
      {EXTRACTION_LABEL.failed}
    </span>
  );
}

function DocumentCard({
  doc,
  uploaderLabel,
  onDelete,
  canDelete,
}: {
  doc: CaseDocument;
  uploaderLabel: string;
  onDelete: (id: string) => void;
  canDelete: boolean;
}) {
  const downloadDocument = useDownloadDocument();

  return (
    <Card compact>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <FileText className="w-8 h-8 text-content-secondary shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-content-primary truncate" title={doc.filenameOriginal}>
              {doc.filenameOriginal}
            </p>
            <p className="text-xs text-content-secondary mt-0.5" title={getDisplayTimestamp(doc.createdAt).title}>
              {uploaderLabel} · {getDisplayTimestamp(doc.createdAt).display}
            </p>
            <div className="mt-2">
              <ExtractionBadge status={doc.extractionStatus} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <IconButton
            size="sm"
            aria-label={`Download ${doc.filenameOriginal}`}
            onClick={() => downloadDocument.mutate({ documentId: doc.id, filename: doc.filenameOriginal })}
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </IconButton>
          {canDelete && (
            <IconButton size="sm" aria-label={`Delete ${doc.filenameOriginal}`} onClick={() => onDelete(doc.id)}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </IconButton>
          )}
        </div>
      </div>

      {doc.extractionStatus === 'success' && doc.aiSummary?.urgentActionRequired && (
        <div className="bg-danger-bg border-l-4 border-danger-solid p-3 rounded-md mt-3">
          <p className="text-sm font-semibold text-danger-fg flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            Requires urgent action
          </p>
        </div>
      )}

      {doc.extractionStatus === 'success' && doc.aiSummary && (
        <div className="bg-ai-bg border-l-4 border-ai-solid p-3 rounded-md mt-3">
          <p className="text-xs font-medium text-ai-fg flex items-center gap-1.5 mb-2">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            AI summary
          </p>
          {doc.aiSummary.summaryBullets.length > 0 ? (
            <ul className="text-sm text-content-body list-disc pl-4 space-y-1">
              {doc.aiSummary.summaryBullets.map((bullet, i) => (
                <li key={i}>{bullet}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-content-secondary">No summary points extracted.</p>
          )}
          {doc.aiSummary.deadlines.length > 0 && (
            <dl className="text-xs text-content-body mt-2 space-y-1">
              {doc.aiSummary.deadlines.map((deadline, i) => (
                <div key={i} className="flex gap-1.5">
                  <dt className="font-medium">{deadline.date}:</dt>
                  <dd>{deadline.description}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-xs text-content-secondary mt-2">
            Confidence: {Math.round(doc.aiSummary.confidence * 100)}%
          </p>
        </div>
      )}
    </Card>
  );
}

export interface DocumentsTabProps {
  caseId: string;
  canUpload: boolean;
  canDelete: boolean;
  citizenName: string;
  assignedVolunteerId?: string;
  assignedVolunteerName?: string;
}

export function DocumentsTab({
  caseId,
  canUpload,
  canDelete,
  citizenName,
  assignedVolunteerId,
  assignedVolunteerName,
}: DocumentsTabProps) {
  const { data, isLoading, isError, refetch } = useDocuments(caseId);
  const uploadDocument = useUploadDocument(caseId);
  const deleteDocument = useDeleteDocument(caseId);
  const [uploadProgress, setUploadProgress] = useState<number | undefined>(undefined);

  if (isLoading) return <SkeletonList rows={2} label="Loading documents" />;
  if (isError) return <Alert variant="danger" title="Couldn't load documents" onRetry={() => refetch()} />;

  const documents = data ?? [];

  return (
    <div className="space-y-6">
      {canUpload && (
        <FileUploadZone
          uploading={uploadDocument.isPending}
          progress={uploadProgress}
          onFileSelected={(file) => {
            setUploadProgress(0);
            uploadDocument.mutate(
              { file, docType: 'other', onProgress: setUploadProgress },
              { onSettled: () => setUploadProgress(undefined) },
            );
          }}
        />
      )}

      {documents.length === 0 ? (
        <EmptyState icon={FileText} title="No documents yet" description="Upload one to get started." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              uploaderLabel={getUploaderLabel(doc.uploaderUserId, citizenName, assignedVolunteerId, assignedVolunteerName)}
              canDelete={canDelete}
              onDelete={(id) => deleteDocument.mutate(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
