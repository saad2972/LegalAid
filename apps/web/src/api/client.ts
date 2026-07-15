import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/authStore';

interface ErrorEnvelope {
  code?: string;
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  try {
    const response = await axios.post<{ accessToken: string }>(
      '/auth/refresh',
      undefined,
      { baseURL: import.meta.env.VITE_API_URL, withCredentials: true },
    );
    return response.data.accessToken;
  } catch {
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorEnvelope>) => {
    const config = error.config as RetriableRequestConfig | undefined;
    const code = error.response?.data?.code;

    if (error.response?.status !== 401 || code !== 'TOKEN_EXPIRED' || !config || config._retried) {
      return Promise.reject(error);
    }

    config._retried = true;

    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
    }

    const newAccessToken = await refreshPromise;

    if (!newAccessToken) {
      useAuthStore.getState().clearSession();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    const { user } = useAuthStore.getState();
    if (user) {
      useAuthStore.getState().setSession(user, newAccessToken);
    }

    config.headers.set('Authorization', `Bearer ${newAccessToken}`);
    return apiClient(config);
  },
);
