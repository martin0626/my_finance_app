import { z } from 'zod';
import { useSearch } from './useSearch';

const entrySearch = z.object({
  entry: z.string().optional().catch(undefined),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});

// Opens Add expense, or a transaction to edit, on top of any page.
// It is in the URL, so the back button closes it and the page stays underneath.
export function useEntry() {
  const [{ entry, date }, setSearch] = useSearch(entrySearch);

  return {
    entry, // undefined: closed, 'new': add, anything else: transaction id
    date,
    open: (options: { id?: string; date?: string } = {}) =>
      setSearch({ entry: options.id ?? 'new', date: options.date }),
    close: () =>
      setSearch({ entry: undefined, date: undefined }, { replace: true }),
  };
}
