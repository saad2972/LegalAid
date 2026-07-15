import { MessageThread, SkeletonList, Alert, Card } from '@/components/ui';
import { Lock } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types';
import { formatRelative } from '@/utils/dates';
import { useMessages, useSendMessage } from '@/features/messages/hooks/useMessages';

export interface MessagesTabProps {
  caseId: string;
  isClaimed: boolean;
  highlightMessageId?: string | null;
}

export function MessagesTab({ caseId, isClaimed, highlightMessageId }: MessagesTabProps) {
  const user = useAuthStore((state) => state.user);
  const { data, isLoading, isError, refetch } = useMessages(caseId);
  const sendMessage = useSendMessage(caseId);

  const isStaff = user?.role === Role.VOLUNTEER || user?.role === Role.SUPERVISOR || user?.role === Role.ADMIN;
  const isCitizen = user?.role === Role.CITIZEN;

  if (isLoading) return <SkeletonList rows={3} label="Loading messages" />;
  if (isError) return <Alert variant="danger" title="Couldn't load messages" onRetry={() => refetch()} />;

  if (isCitizen && !isClaimed) {
    return (
      <Card compact>
        <p className="text-sm text-content-secondary flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          Waiting for a volunteer lawyer to claim this case.
        </p>
      </Card>
    );
  }

  const visibleMessages = (data?.items ?? []).filter((m) => isStaff || !m.isInternal);

  const threadMessages = visibleMessages.map((m) => ({
    id: m.id,
    authorName: m.authorName,
    timestamp: formatRelative(m.createdAt),
    content: m.body,
    isOwn: m.authorUserId === user?.id,
    isInternalNote: m.isInternal,
    sendState: 'sendState' in m ? (m as unknown as { sendState: 'pending' | 'failed' }).sendState : ('sent' as const),
  }));

  return (
    <MessageThread
      messages={threadMessages}
      canSendInternalNotes={isStaff}
      onSend={(content, isInternalNote) => sendMessage.mutate({ body: content, isInternal: isInternalNote })}
      onRetry={(messageId) => {
        const failed = visibleMessages.find((m) => m.id === messageId);
        if (failed) sendMessage.mutate({ body: failed.body, isInternal: failed.isInternal });
      }}
      className="h-[60vh]"
      highlightMessageId={highlightMessageId}
    />
  );
}
