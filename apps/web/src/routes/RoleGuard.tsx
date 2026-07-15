import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore, rehydrateAuthOnBoot } from '@/stores/authStore';
import { Spinner } from '@/components/ui';
import type { Role } from '@/types';
import NotFoundPage from '../features/auth/NotFoundPage';

export interface RoleGuardProps {
  allowedRoles: Role[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const location = useLocation();
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const [refreshing, setRefreshing] = useState(() => !useAuthStore.getState().accessToken);

  // Runs exactly once per mount (empty deps) — this intentionally does NOT
  // depend on `accessToken`. The rehydration chain itself sets accessToken via
  // setSession() partway through; if this effect depended on accessToken, that
  // write would retrigger the effect (cleanup + rerun) before the in-flight
  // promise's own .then() fires, marking it "cancelled" and permanently
  // stranding `refreshing=true` — the app would hang on the loading spinner
  // forever on every cold boot (full reload / deep link while logged out
  // in-memory). We only care about the value at mount time, not live updates.
  useEffect(() => {
    if (useAuthStore.getState().accessToken) {
      setRefreshing(false);
      return;
    }
    let cancelled = false;
    rehydrateAuthOnBoot().then(() => {
      if (!cancelled) setRefreshing(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (refreshing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" label="Loading your session" />
      </div>
    );
  }

  if (!accessToken || !user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  // Wrong role never renders a 403 — it renders the same Not Found page as a
  // missing resource, so scope can't be inferred from the response (FR-009).
  if (!allowedRoles.includes(user.role)) {
    return <NotFoundPage />;
  }

  return <>{children}</>;
}
