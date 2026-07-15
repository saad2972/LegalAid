import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './authStore';
import type { User } from '@/types';

const testUser: User = { id: 'u-1', name: 'Sarah Chen', email: 'sarah@citizen.test', role: 'citizen' };

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('stores the access token and user in memory only', () => {
    useAuthStore.getState().setSession(testUser, 'token-abc');

    const state = useAuthStore.getState();
    expect(state.user).toEqual(testUser);
    expect(state.accessToken).toBe('token-abc');
  });

  it('never writes the access token to localStorage or sessionStorage (NFR-S01)', () => {
    useAuthStore.getState().setSession(testUser, 'token-abc');

    const localStorageDump = JSON.stringify(localStorage);
    const sessionStorageDump = JSON.stringify(sessionStorage);

    expect(localStorageDump).not.toContain('token-abc');
    expect(sessionStorageDump).not.toContain('token-abc');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('clears the session on clearSession', () => {
    useAuthStore.getState().setSession(testUser, 'token-abc');
    useAuthStore.getState().clearSession();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
  });
});
