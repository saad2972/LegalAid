import { Lock, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { Tooltip } from './Tooltip';
import { Spinner } from './Spinner';

export interface LetterSection {
  key: string;
  heading: string;
  content: string;
  placeholder: string;
  readOnly?: boolean;
}

export interface LetterProvenance {
  model: string;
  promptVersion: string;
}

export interface LetterEditorProps {
  sections: LetterSection[];
  onSectionChange: (key: string, content: string) => void;
  onDraftWithAi: () => void;
  onSaveDraft: () => void;
  onApproveAndSend: () => void;
  aiDrafting?: boolean;
  onCancelAiDrafting?: () => void;
  aiFallbackActive?: boolean;
  provenance?: LetterProvenance;
  hasChanges?: boolean;
  approved?: { approvedAt: string; approvedByName: string };
}

export function LetterEditor({
  sections,
  onSectionChange,
  onDraftWithAi,
  onSaveDraft,
  onApproveAndSend,
  aiDrafting = false,
  onCancelAiDrafting,
  aiFallbackActive = false,
  provenance,
  hasChanges = false,
  approved,
}: LetterEditorProps) {
  if (approved) {
    return (
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="bg-success-bg text-success-fg text-sm font-medium px-4 py-3">
          Approved and sent on {approved.approvedAt} by {approved.approvedByName}
        </div>
        <div className="p-6 space-y-6">
          {sections.map((section) => (
            <div key={section.key}>
              <h4 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-2">{section.heading}</h4>
              <p className="text-sm text-content-body whitespace-pre-wrap">{section.content}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const canApprove = sections.every((section) => section.content.trim().length > 0);
  const aiFallbackReason = 'AI drafting is unavailable right now. You can draft manually — the section headings are ready.';
  const draftAiButton = (
    <Button
      variant="outline"
      size="sm"
      onClick={onDraftWithAi}
      disabled={aiFallbackActive}
      title={aiFallbackActive ? aiFallbackReason : undefined}
      className="text-ai-fg border-ai-solid hover:bg-ai-bg"
    >
      <Sparkles className="w-4 h-4" aria-hidden="true" />
      Draft with AI
    </Button>
  );

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-4">
        <div>
          {aiFallbackActive ? (
            <Tooltip content="AI drafting is unavailable right now. You can draft manually — the section headings are ready.">
              <span>{draftAiButton}</span>
            </Tooltip>
          ) : (
            draftAiButton
          )}
          {provenance && (
            <p className="text-xs text-content-secondary mt-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-ai-solid" aria-hidden="true" />
              Drafted with AI · {provenance.model} · prompt v{provenance.promptVersion}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onSaveDraft} disabled={!hasChanges}>
            Save draft
          </Button>
          <Button size="sm" onClick={onApproveAndSend} disabled={!canApprove} className="px-8">
            Approve &amp; Send
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {sections.map((section) => (
          <div key={section.key}>
            <h4 className="text-xs uppercase tracking-wide font-medium text-content-secondary mb-2">{section.heading}</h4>
            {section.readOnly ? (
              <div className="rounded-md bg-surface-sunken p-3 text-sm text-content-body flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-content-secondary" aria-hidden="true" />
                <div>
                  <p className="whitespace-pre-wrap">{section.content}</p>
                  <p className="text-xs text-content-secondary mt-1">This disclaimer is required and cannot be edited.</p>
                </div>
              </div>
            ) : (
              <textarea
                value={section.content}
                onChange={(event) => onSectionChange(section.key, event.target.value)}
                placeholder={section.placeholder}
                rows={3}
                aria-label={section.heading}
                className={cn(
                  'w-full px-4 py-2.5 text-base rounded-md resize-y min-h-[80px]',
                  'bg-surface-raised text-content-primary placeholder:text-content-disabled',
                  'border border-border-strong hover:border-slate-400',
                  'focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary',
                )}
              />
            )}
          </div>
        ))}
      </div>

      {aiDrafting && (
        <div className="absolute inset-0 bg-surface-raised/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 rounded-xl">
          <Spinner size="lg" label="Drafting with AI" />
          <p className="text-sm text-content-body">Drafting with AI — this can take up to 30 seconds.</p>
          <Button variant="secondary" size="sm" onClick={onCancelAiDrafting}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
