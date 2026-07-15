import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useSocketStore } from '@/stores/socketStore';

function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}

export function OfflineBanner() {
  const socketStatus = useSocketStore((state) => state.status);
  const online = useOnlineStatus();

  if (online && socketStatus === 'connected') return null;

  const isReconnecting = online && socketStatus === 'reconnecting';
  const message = isReconnecting ? "You're offline — reconnecting…" : "You're offline. Some features are unavailable.";

  return (
    <div
      role="status"
      aria-live="assertive"
      className="w-full bg-warning-bg text-warning-fg text-sm font-medium py-2 px-4 flex items-center justify-center gap-2"
    >
      {isReconnecting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {message}
    </div>
  );
}
