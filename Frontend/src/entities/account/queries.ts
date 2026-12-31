import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { api, dataOf } from '@/shared/api';
import type { CreateAccount, UpdateAccount } from './types';

/** Other entities invalidate these, because balances follow the transactions. */
export const accountKeys = {
  all: ['accounts'] as const,
};

export const accountQueries = {
  /** Archived ones too: old transactions still show their names. */
  list: () =>
    queryOptions({
      queryKey: accountKeys.all,
      queryFn: ({ signal }) =>
        dataOf(
          api.GET('/api/v1/accounts', {
            params: { query: { includeArchived: 'true' } },
            signal,
          }),
        ).then(({ items }) => items),
    }),
};

export function useCreateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (account: CreateAccount) =>
      dataOf(api.POST('/api/v1/accounts', { body: account })),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: UpdateAccount }) =>
      dataOf(
        api.PATCH('/api/v1/accounts/{id}', {
          params: { path: { id } },
          body: changes,
        }),
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: accountKeys.all }),
  });
}
