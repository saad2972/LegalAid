import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  setSession: (user: User, accessToken: string) => void;
  clearSession: () => void;
}

// Access token lives in memory only — never persisted (NFR-S01).
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => set({ user, accessToken }),
  clearSession: () => set({ user: null, accessToken: null }),
}));

let rehydratePromise: Promise<boolean> | null = null;

// Single-flight silent refresh, called once from RoleGuard/root shell before
// rendering protected routes. Reuses the in-flight promise on concurrent calls.
export function rehydrateAuthOnBoot(): Promise<boolean> {
  if (!rehydratePromise) {
    rehydratePromise = Promise.all([import('@/features/auth/api/auth'), import('@/socket')])
      .then(([{ refreshToken }, { connectSocket }]) =>
        refreshToken().then(({ accessToken, user }) => {
          useAuthStore.getState().setSession(user, accessToken);
          connectSocket(accessToken);
          return true;
        }),
      )
      .catch(() => false)
      .finally(() => {
        rehydratePromise = null;
      });
  }
  return rehydratePromise;
}
