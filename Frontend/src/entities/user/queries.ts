import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/shared/api';
import type { UpdateUser } from './types';

const userKeys = {
  me: ['user', 'me'] as const,
};

export const userQueries = {
  me: () =>
    queryOptions({
      queryKey: userKeys.me,
      queryFn: async ({ signal }) => {
        const { data } = await api.GET('/api/v1/auth/me', { signal });
        return data;
      },
    }),
};

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: UpdateUser) => {
      const { data } = await api.PATCH('/api/v1/users/me', { body: changes });
      return data;
    },
    onSuccess: (user) => queryClient.setQueryData(userKeys.me, user),
  });
}

export const useSignOut = () =>
  useMutation({ mutationFn: () => api.POST('/api/v1/auth/logout') });

/** Signing in leaves the app: open it as a full page, not with the router. */
export const googleSignInUrl = '/api/v1/auth/google';
