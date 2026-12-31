import { z } from 'zod';
import { isDay, today } from '@/shared/lib/dates';
import { useHomeDate } from './useHomeDate';
import { useSearch } from './useSearch';

const entrySearch = z.object({
  entry: z.string().optional().catch(undefined),
  date: z
    .string()
    .refine((date) => isDay(date) && date <= today())
    .optional()
    .catch(undefined),
});

// Opens Add expense, or a transaction to edit, on top of any page.
// It is in the URL, so the back button closes it and the page stays underneath.
export function useEntry() {
  const [{ entry, date }, setSearch] = useSearch(entrySearch);
  const { newEntryDay } = useHomeDate();

  return {
    entry, // undefined: closed, 'new': add, anything else: transaction id
    date,
    /** Without an id, a new one: on Home on the day it shows, elsewhere today. */
    open: ({ id }: { id?: string } = {}) =>
      setSearch(id ? { entry: id } : { entry: 'new', date: newEntryDay }),
    close: () =>
      setSearch({ entry: undefined, date: undefined }, { replace: true }),
  };
}
