import { useEffect, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Lock, Send } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Avatar } from './Avatar';
import { Button } from './Button';

export interface ThreadMessage {
  id: string;
  authorName: string;
  timestamp: string;
  content: string;
  isOwn: boolean;
  isInternalNote: boolean;
  sendState?: 'sent' | 'pending' | 'failed';
}

export interface MessageThreadProps {
  messages: ThreadMessage[];
  /** Only present for staff — citizens never see the toggle or internal notes. */
  canSendInternalNotes?: boolean;
  onSend: (content: string, isInternalNote: boolean) => void;
  onRetry?: (messageId: string) => void;
  className?: string;
  /** Scrolled into view and briefly highlighted once messages render — set from a notification's `?highlight=` param. */
  highlightMessageId?: string | null;
}

export function MessageThread({
  messages,
  canSendInternalNotes = false,
  onSend,
  onRetry,
  className,
  highlightMessageId,
}: MessageThreadProps) {
  const [draft, setDraft] = useState('');
  const [composeMode, setComposeMode] = useState<'message' | 'note'>('message');

  useEffect(() => {
    if (!highlightMessageId) return;
    const el = document.getElementById(`message-${highlightMessageId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightMessageId, messages]);

  function submit() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSend(trimmed, composeMode === 'note');
    setDraft('');
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className={cn('flex flex-col h-full', className)}>
      <div role="log" aria-live="polite" aria-atomic="false" className="flex-1 overflow-y-auto max-w-3xl mx-auto w-full space-y-4 py-4">
        {messages.map((message) => (
          <div
            key={message.id}
            id={`message-${message.id}`}
            className={cn(
              'flex gap-3 rounded-lg transition-colors duration-fast',
              message.isOwn && 'flex-row-reverse',
              message.id === highlightMessageId && 'bg-brand-primary-subtle',
            )}
          >
            <Avatar name={message.authorName} size="sm" />
            <div className={cn('flex flex-col', message.isOwn && 'items-end')}>
              <span className="sr-only">
                Message from {message.authorName} at {message.timestamp}:
              </span>
              <div
                className={cn(
                  'rounded-2xl px-4 py-3 max-w-md',
                  message.isInternalNote
                    ? 'bg-amber-50 border border-amber-200 text-content-body'
                    : message.isOwn
                      ? 'bg-brand-primary text-content-inverse'
                      : 'bg-surface-sunken text-content-body',
                  message.sendState === 'pending' && 'opacity-60',
                  message.sendState === 'failed' && 'border border-danger-solid',
                )}
              >
                {message.isInternalNote && (
                  <span className="text-xs font-medium text-warning-fg mb-1 flex items-center gap-1">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    Internal note
                  </span>
                )}
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                {message.sendState === 'pending' && (
                  <p role="status" className="text-xs mt-1 italic">
                    Sending…
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-content-secondary">
                  {message.authorName} · {message.timestamp}
                </span>
                {message.sendState === 'failed' && (
                  <button
                    type="button"
                    onClick={() => onRetry?.(message.id)}
                    className="text-xs font-medium text-danger-fg hover:underline"
                  >
                    Failed — retry
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="sticky bottom-0 border-t border-border bg-surface-raised p-4">
        {canSendInternalNotes && (
          <div className="inline-flex bg-surface-sunken p-1 rounded-lg mb-3" role="group" aria-label="Message visibility">
            <button
              type="button"
              aria-pressed={composeMode === 'message'}
              data-active={composeMode === 'message'}
              onClick={() => setComposeMode('message')}
              className="px-3 py-1.5 text-sm rounded-md transition-colors duration-fast data-[active=true]:bg-surface-raised data-[active=true]:shadow-sm data-[active=true]:text-content-primary data-[active=false]:text-content-secondary"
            >
              Message citizen
            </button>
            <button
              type="button"
              aria-pressed={composeMode === 'note'}
              data-active={composeMode === 'note'}
              onClick={() => setComposeMode('note')}
              className="px-3 py-1.5 text-sm rounded-md transition-colors duration-fast data-[active=true]:bg-surface-raised data-[active=true]:shadow-sm data-[active=true]:text-content-primary data-[active=false]:text-content-secondary"
            >
              Internal note
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Write a message… (Ctrl/Cmd+Enter to send)"
            aria-label={composeMode === 'note' ? 'Write an internal note' : 'Write a message'}
            className={cn(
              'flex-1 max-h-40 px-4 py-2.5 text-base rounded-md resize-none',
              'bg-surface-raised text-content-primary placeholder:text-content-disabled',
              'border border-border-strong hover:border-slate-400',
              'focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary',
            )}
          />
          <Button type="submit" disabled={!draft.trim()} aria-label="Send message">
            <Send className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </div>
  );
}
