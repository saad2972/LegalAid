import { io, type Socket } from 'socket.io-client';
import type { QueryClient } from '@tanstack/react-query';
import { useSocketStore } from '@/stores/socketStore';
import { useUiStore } from '@/stores/uiStore';
import { queryKeys } from '@/api/queryKeys';
import { registerSocketHandlers, unregisterSocketHandlers, subscribeToCase } from './handlers';

let socket: Socket | null = null;
let lastSeenTs: string | null = null;
let boundQueryClient: QueryClient | null = null;

export function connectSocket(accessToken: string, queryClient?: QueryClient): void {
  if (socket) {
    unregisterSocketHandlers(socket);
    socket.disconnect();
  }

  boundQueryClient = queryClient ?? boundQueryClient;

  socket = io(import.meta.env.VITE_WS_URL, {
    auth: { token: accessToken },
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30_000,
  });

  useSocketStore.getState().setStatus('reconnecting');

  if (boundQueryClient) {
    registerSocketHandlers(socket, boundQueryClient);
  }

  socket.on('connect', () => {
    useSocketStore.getState().setStatus('connected');
    catchUpAfterReconnect();
  });

  socket.on('disconnect', () => {
    useSocketStore.getState().setStatus('disconnected');
  });

  socket.io.on('reconnect_attempt', () => {
    useSocketStore.getState().setStatus('reconnecting');
  });

  socket.on('connect_error', (error: Error & { data?: { code?: string } }) => {
    if (error.data?.code === 'TOKEN_EXPIRED') {
      refreshAndReconnect();
    }
  });
}

async function refreshAndReconnect(): Promise<void> {
  const { refreshToken } = await import('@/features/auth/api/auth');
  const { useAuthStore } = await import('@/stores/authStore');
  try {
    const { accessToken, user } = await refreshToken();
    useAuthStore.getState().setSession(user, accessToken);
    connectSocket(accessToken);
  } catch {
    useSocketStore.getState().setStatus('disconnected');
  }
}

function catchUpAfterReconnect(): void {
  const activeCaseId = useUiStore.getState().activeCaseId;
  if (socket && activeCaseId) {
    subscribeToCase(socket, activeCaseId);
  }

  if (!lastSeenTs || !boundQueryClient) {
    lastSeenTs = new Date().toISOString();
    return;
  }

  const since = lastSeenTs;
  lastSeenTs = new Date().toISOString();

  if (activeCaseId) {
    import('@/features/messages/api/messages').then(({ listMessagesSince }) => {
      listMessagesSince(activeCaseId, since).then((result) => {
        boundQueryClient?.setQueryData(queryKeys.messages(activeCaseId), (old: { items: unknown[] } | undefined) => ({
          items: [...(old?.items ?? []), ...result.items],
        }));
      });
    });
  }

  boundQueryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
}

export function disconnectSocket(): void {
  if (socket) {
    unregisterSocketHandlers(socket);
    socket.disconnect();
  }
  socket = null;
  lastSeenTs = null;
  useSocketStore.getState().setStatus('disconnected');
}

export function getSocket(): Socket | null {
  return socket;
}

/** Registers query-invalidation handlers on the current socket once a QueryClient becomes available. */
export function bindSocketQueryClient(queryClient: QueryClient): void {
  if (boundQueryClient === queryClient) return;
  boundQueryClient = queryClient;
  if (socket) {
    unregisterSocketHandlers(socket);
    registerSocketHandlers(socket, queryClient);
  }
}
