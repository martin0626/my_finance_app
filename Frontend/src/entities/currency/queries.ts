import { queryOptions } from '@tanstack/react-query';
import { api, dataOf } from '@/shared/api';

const currencyKeys = {
  list: ['currencies'] as const,
};

export const currencyQueries = {
  list: () =>
    queryOptions({
      queryKey: currencyKeys.list,
      queryFn: ({ signal }) =>
        dataOf(api.GET('/api/v1/currencies', { signal })).then(
          ({ items }) => items,
        ),
      // They only change with a new version of the backend.
      staleTime: Infinity,
    }),
};
