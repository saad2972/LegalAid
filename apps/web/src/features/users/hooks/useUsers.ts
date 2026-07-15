import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as usersApi from '../api/users';

export function useUsersList(params: usersApi.UserListParams = {}) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: () => usersApi.listUsers(params),
  });
}

export function useInviteVolunteer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: usersApi.inviteVolunteer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useUpdateCapacity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, maxActiveCases }: { userId: string; maxActiveCases: number }) =>
      usersApi.updateCapacity(userId, maxActiveCases),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: usersApi.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, body }: { userId: string; body: usersApi.UpdateUserBody }) =>
      usersApi.updateUser(userId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: usersApi.deactivateUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
