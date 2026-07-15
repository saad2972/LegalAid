import { useState } from 'react';
import { format } from 'date-fns';
import { FileText } from 'lucide-react';
import { SkeletonList, Alert, EmptyState, Card, Button, Modal, LetterEditor, toast } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';
import {
  useLetters,
  useCreateLetter,
  useUpdateLetter,
  useApproveLetter,
  useDraftLetterWithAi,
} from '@/features/letters/hooks/useLetters';
import type { Letter } from '@/types';

export interface LettersTabProps {
  caseId: string;
  isCitizen: boolean;
  aiFallbackActive: boolean;
}

function ReadOnlyLetterViewer({ letter }: { letter: Letter }) {
  return (
    <Card>
      {letter.approvedAt && (
        <p className="text-xs text-success-fg font-medium mb-4">
          Approved and sent on {format(new Date(letter.approvedAt), 'd MMM yyyy')} by {letter.approvedByName}
        </p>
      )}
      <div className="space-y-4">
        {letter.sections.map((section) => (
          <div key={section.key}>
            <h4 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-1">{section.heading}</h4>
            <p className="text-sm text-content-body whitespace-pre-wrap">{section.content}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function LettersTab({ caseId, isCitizen, aiFallbackActive }: LettersTabProps) {
  const { data, isLoading, isError, refetch } = useLetters(caseId);
  const createLetter = useCreateLetter(caseId);
  const updateLetter = useUpdateLetter(caseId);
  const approveLetter = useApproveLetter(caseId);
  const draftLetterWithAi = useDraftLetterWithAi(caseId);

  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [confirmModalLetterId, setConfirmModalLetterId] = useState<string | null>(null);
  const [aiDrafting, setAiDrafting] = useState(false);

  if (isLoading) return <SkeletonList rows={2} label="Loading letters" />;
  if (isError) return <Alert variant="danger" title="Couldn't load letters" onRetry={() => refetch()} />;

  const allLetters = data ?? [];
  const visibleLetters = isCitizen ? allLetters.filter((l) => l.status === 'sent') : allLetters;
  const editingLetter = allLetters.find((l) => l.id === editingLetterId);
  const confirmLetter = allLetters.find((l) => l.id === confirmModalLetterId);

  if (editingLetter) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setEditingLetterId(null)}
          className="text-sm font-medium text-content-link hover:text-content-link-hover hover:underline mb-4"
        >
          ← Back to letters
        </button>
        <LetterEditor
          sections={editingLetter.sections.map((s) => ({ ...s, placeholder: `${s.heading} goes here…` }))}
          hasChanges
          aiFallbackActive={aiFallbackActive}
          aiDrafting={aiDrafting}
          provenance={editingLetter.aiGenerated ? { model: editingLetter.aiModel ?? '', promptVersion: editingLetter.aiPromptVersion ?? '' } : undefined}
          onSectionChange={(key, content) => {
            const nextSections = editingLetter.sections.map((s) => (s.key === key ? { ...s, content } : s));
            updateLetter.mutate({ letterId: editingLetter.id, sections: nextSections });
          }}
          onSaveDraft={() => updateLetter.mutate({ letterId: editingLetter.id, sections: editingLetter.sections })}
          onDraftWithAi={() => {
            setAiDrafting(true);
            draftLetterWithAi.mutate(editingLetter.id, {
              onSuccess: (letter) => {
                if (letter.aiFallback) {
                  toast.warning('AI drafting is temporarily unavailable — please write the letter manually.');
                }
              },
              onError: (error) => {
                const envelope = getErrorEnvelope(error);
                toast.error(envelope?.message ?? "Couldn't draft this letter with AI.");
              },
              onSettled: () => setAiDrafting(false),
            });
          }}
          onCancelAiDrafting={() => setAiDrafting(false)}
          onApproveAndSend={() => setConfirmModalLetterId(editingLetter.id)}
        />

        <Modal
          open={Boolean(confirmLetter)}
          onOpenChange={(open) => !open && setConfirmModalLetterId(null)}
          title="Approve & Send letter"
          size="xl"
          disableEscapeAndOverlayClose
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmModalLetterId(null)}>
                Cancel
              </Button>
              <Button
                className="px-8"
                loading={approveLetter.isPending}
                onClick={() => {
                  if (confirmLetter) {
                    approveLetter.mutate(confirmLetter.id, {
                      onSuccess: () => {
                        setConfirmModalLetterId(null);
                        setEditingLetterId(null);
                      },
                    });
                  }
                }}
              >
                Approve &amp; Send
              </Button>
            </>
          }
        >
          {confirmLetter && (
            <div className="space-y-4">
              {confirmLetter.sections.map((section) => (
                <div key={section.key}>
                  <h4 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-1">{section.heading}</h4>
                  <p className="text-sm text-content-body whitespace-pre-wrap">{section.content}</p>
                </div>
              ))}
            </div>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!isCitizen && (
        <div className="flex justify-end">
          <Button onClick={() => createLetter.mutate({ useAi: false }, { onSuccess: (letter) => setEditingLetterId(letter.id) })}>
            New letter
          </Button>
        </div>
      )}

      {visibleLetters.length === 0 ? (
        <EmptyState icon={FileText} title="No letters yet" />
      ) : (
        <div className="space-y-3">
          {visibleLetters.map((letter) =>
            letter.status === 'sent' ? (
              <div key={letter.id}>
                <ReadOnlyLetterViewer letter={letter} />
              </div>
            ) : (
              <Card
                key={letter.id}
                interactive
                compact
                onClick={() => setEditingLetterId(letter.id)}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-content-primary">Draft letter</p>
                  <span className="text-xs text-content-secondary">Not yet sent</span>
                </div>
              </Card>
            ),
          )}
        </div>
      )}
    </div>
  );
}
