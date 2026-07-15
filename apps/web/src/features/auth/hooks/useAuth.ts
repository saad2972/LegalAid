import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { QueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import * as authApi from '../api/auth';
import type { AuthResponse } from '../api/auth';

function useNextOrDefault(): string {
  const [searchParams] = useSearchParams();
  return searchParams.get('next') ?? '/dashboard';
}

function applySession({ user, accessToken }: AuthResponse, queryClient: QueryClient): void {
  useAuthStore.getState().setSession(user, accessToken);
  connectSocket(accessToken, queryClient);
}

export function useLogin() {
  const navigate = useNavigate();
  const next = useNextOrDefault();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      applySession(data, queryClient);
      navigate(next, { replace: true });
    },
  });
}

export function useRegister() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      applySession(data, queryClient);
      navigate('/dashboard', { replace: true });
    },
  });
}

export function useLogout() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      useAuthStore.getState().clearSession();
      disconnectSocket();
      navigate('/login', { replace: true });
    },
  });
}

export function useResetPasswordRequest() {
  return useMutation({
    mutationFn: authApi.resetPasswordRequest,
  });
}

export function useResetPasswordConfirm() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.resetPasswordConfirm,
    onSuccess: () => {
      navigate('/login', { replace: true });
    },
  });
}

export function useAcceptInvite() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.acceptInvite,
    onSuccess: (data) => {
      applySession(data, queryClient);
      navigate('/dashboard', { replace: true });
    },
  });
}
