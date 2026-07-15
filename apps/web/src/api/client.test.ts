import { describe, it, expect, beforeEach, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { apiClient } from './client';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types';

const API_BASE = import.meta.env.VITE_API_URL;

function url(path: string): string {
  return `${API_BASE}${path}`;
}

const testUser = { id: 'u-1', name: 'Sarah Chen', email: 'sarah@citizen.test', role: Role.CITIZEN };

describe('apiClient response interceptor', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    vi.restoreAllMocks();
  });

  it('refreshes the token on a 401 TOKEN_EXPIRED and retries the original request', async () => {
    useAuthStore.getState().setSession(testUser, 'expired-token');

    let protectedCallCount = 0;
    server.use(
      http.get(url('/protected'), ({ request }) => {
        protectedCallCount += 1;
        const auth = request.headers.get('Authorization');
        if (auth === 'Bearer expired-token') {
          return HttpResponse.json({ code: 'TOKEN_EXPIRED', message: 'Token expired' }, { status: 401 });
        }
        return HttpResponse.json({ ok: true, auth });
      }),
      http.post(url('/auth/refresh'), () =>
        HttpResponse.json({ accessToken: 'fresh-token', user: testUser }),
      ),
    );

    const response = await apiClient.get('/protected');

    expect(response.data).toEqual({ ok: true, auth: 'Bearer fresh-token' });
    expect(protectedCallCount).toBe(2);
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
  });

  it('queues concurrent 401s behind a single refresh call', async () => {
    useAuthStore.getState().setSession(testUser, 'expired-token');

    let refreshCallCount = 0;
    server.use(
      http.get(url('/protected'), ({ request }) => {
        const auth = request.headers.get('Authorization');
        if (auth === 'Bearer expired-token') {
          return HttpResponse.json({ code: 'TOKEN_EXPIRED', message: 'Token expired' }, { status: 401 });
        }
        return HttpResponse.json({ ok: true });
      }),
      http.post(url('/auth/refresh'), async () => {
        refreshCallCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({ accessToken: 'fresh-token', user: testUser });
      }),
    );

    const [a, b, c] = await Promise.all([
      apiClient.get('/protected'),
      apiClient.get('/protected'),
      apiClient.get('/protected'),
    ]);

    expect(a.data).toEqual({ ok: true });
    expect(b.data).toEqual({ ok: true });
    expect(c.data).toEqual({ ok: true });
    expect(refreshCallCount).toBe(1);
  });

  it('clears the session when refresh fails', async () => {
    useAuthStore.getState().setSession(testUser, 'expired-token');

    server.use(
      http.get(url('/protected'), () =>
        HttpResponse.json({ code: 'TOKEN_EXPIRED', message: 'Token expired' }, { status: 401 }),
      ),
      http.post(url('/auth/refresh'), () =>
        HttpResponse.json({ code: 'TOKEN_INVALID', message: 'No refresh token' }, { status: 401 }),
      ),
    );

    await expect(apiClient.get('/protected')).rejects.toThrow();

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
