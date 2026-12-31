import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { api, dataOf } from '@/shared/api';
import type { CreateCategory, UpdateCategory } from './types';

const categoryKeys = {
  all: ['categories'] as const,
};

export const categoryQueries = {
  /** Archived ones too: old transactions still show their names. */
  list: () =>
    queryOptions({
      queryKey: categoryKeys.all,
      queryFn: ({ signal }) =>
        dataOf(
          api.GET('/api/v1/categories', {
            params: { query: { includeArchived: 'true' } },
            signal,
          }),
        ).then(({ items }) => items),
    }),
};

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (category: CreateCategory) =>
      dataOf(api.POST('/api/v1/categories', { body: category })),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: UpdateCategory }) =>
      dataOf(
        api.PATCH('/api/v1/categories/{id}', {
          params: { path: { id } },
          body: changes,
        }),
      ),
    // Also the frequent expenses, which leave out archived categories.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
