import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { api, dataOf } from '@/shared/api';
import type { UpdateUser } from './types';

const userKeys = {
  me: ['user', 'me'] as const,
};

export const userQueries = {
  me: () =>
    queryOptions({
      queryKey: userKeys.me,
      queryFn: ({ signal }) => dataOf(api.GET('/api/v1/auth/me', { signal })),
    }),
};

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    // One after the other, so the last change wins.
    scope: { id: 'update-user' },
    mutationFn: (changes: UpdateUser) =>
      dataOf(api.PATCH('/api/v1/users/me', { body: changes })),
    onSuccess: (user) => queryClient.setQueryData(userKeys.me, user),
  });
}

export const useSignOut = () =>
  useMutation({ mutationFn: () => api.POST('/api/v1/auth/logout') });

/** Signing in leaves the app: open it as a full page, not with the router. */
export const googleSignInUrl = '/api/v1/auth/google';
