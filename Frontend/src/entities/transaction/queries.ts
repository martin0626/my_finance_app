import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { accountKeys } from '@/entities/account';
import { api, dataOf } from '@/shared/api';
import type { CreateTransaction, UpdateTransaction } from './types';

export interface TransactionFilter {
  /** First day to include. */
  from?: string;
  /** Last day to include. */
  to?: string;
  kind?: 'income' | 'expense';
  /** Text in the note. */
  search?: string;
  /** With `search`: also everything in these categories. */
  searchCategoryId?: string[];
}

const transactionKeys = {
  all: ['transactions'] as const,
  list: (filter: TransactionFilter) =>
    [...transactionKeys.all, 'list', filter] as const,
  detail: (id: string) => [...transactionKeys.all, 'detail', id] as const,
  dailyTotals: (month: string) =>
    [...transactionKeys.all, 'daily-totals', month] as const,
  frequent: ['transactions', 'frequent'] as const,
};

export const transactionQueries = {
  /** Newest first, one page after the other. */
  list: (filter: TransactionFilter) =>
    infiniteQueryOptions({
      queryKey: transactionKeys.list(filter),
      queryFn: ({ pageParam, signal }) =>
        dataOf(
          api.GET('/api/v1/transactions', {
            params: { query: { ...filter, cursor: pageParam } },
            signal,
          }),
        ),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: transactionKeys.detail(id),
      queryFn: ({ signal }) =>
        dataOf(
          api.GET('/api/v1/transactions/{id}', {
            params: { path: { id } },
            signal,
          }),
        ),
    }),
  /** Spending per day and for the whole month, in the user's currency. */
  dailyTotals: (month: string) =>
    queryOptions({
      queryKey: transactionKeys.dailyTotals(month),
      queryFn: ({ signal }) =>
        dataOf(
          api.GET('/api/v1/transactions/daily-totals', {
            params: { query: { month } },
            signal,
          }),
        ),
    }),
  frequent: () =>
    queryOptions({
      queryKey: transactionKeys.frequent,
      queryFn: ({ signal }) =>
        dataOf(
          api.GET('/api/v1/transactions/frequent', {
            params: { query: { limit: 3 } },
            signal,
          }),
        ).then(({ items }) => items),
    }),
};

/** Lists, totals and balances all follow from the transactions. */
function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: accountKeys.all }),
    ]);
}

export function useCreateTransaction() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (transaction: CreateTransaction) =>
      dataOf(api.POST('/api/v1/transactions', { body: transaction })),
    // Not awaited: the form can close while the page behind it refreshes.
    onSuccess: () => void refresh(),
  });
}

export function useUpdateTransaction() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: UpdateTransaction }) =>
      dataOf(
        api.PATCH('/api/v1/transactions/{id}', {
          params: { path: { id } },
          body: changes,
        }),
      ),
    onSuccess: () => void refresh(),
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) =>
      api.DELETE('/api/v1/transactions/{id}', { params: { path: { id } } }),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: transactionKeys.detail(id) });
      void refresh();
    },
  });
}
