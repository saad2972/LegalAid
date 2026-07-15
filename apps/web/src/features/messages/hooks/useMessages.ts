import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import type { Message } from '@/types';
import * as messagesApi from '../api/messages';
import type { SendMessageBody } from '../api/messages';

export function useMessages(caseId: string) {
  return useQuery({
    queryKey: queryKeys.messages(caseId),
    queryFn: () => messagesApi.listMessages(caseId),
  });
}

interface OptimisticMessage extends Message {
  sendState: 'pending' | 'failed';
}

export function useSendMessage(caseId: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.messages(caseId);

  return useMutation({
    mutationFn: (body: SendMessageBody) => messagesApi.sendMessage(caseId, body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<messagesApi.MessageListResult>(queryKey);

      const optimisticId = `optimistic-${Date.now()}`;
      const optimisticMessage: OptimisticMessage = {
        id: optimisticId,
        caseId,
        authorUserId: 'me',
        authorName: 'You',
        body: body.body,
        isInternal: body.isInternal,
        createdAt: new Date().toISOString(),
        sendState: 'pending',
      };

      queryClient.setQueryData<messagesApi.MessageListResult>(queryKey, (old) => ({
        items: [...(old?.items ?? []), optimisticMessage],
      }));

      return { previous, optimisticId };
    },
    onSuccess: (message, _body, context) => {
      queryClient.setQueryData<messagesApi.MessageListResult>(queryKey, (old) => ({
        items: (old?.items ?? []).map((m) => (m.id === context?.optimisticId ? message : m)),
      }));
    },
    onError: (_error, _body, context) => {
      queryClient.setQueryData<messagesApi.MessageListResult>(queryKey, (old) => ({
        items: (old?.items ?? []).map((m) =>
          m.id === context?.optimisticId ? ({ ...m, sendState: 'failed' } as OptimisticMessage) : m,
        ),
      }));
    },
  });
}
