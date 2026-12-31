import { useLocation } from 'react-router';
import { z } from 'zod';
import { isDay, isMonth, lastDayOf, monthOf, today } from '@/shared/lib/dates';
import { routes } from './paths';
import { useSearch } from './useSearch';

const homeSearch = z.object({
  month: z
    .string()
    .refine((month) => isMonth(month) && month <= monthOf(today()))
    .optional()
    .catch(undefined),
  day: z
    .string()
    .refine((day) => isDay(day) && day <= today())
    .optional()
    .catch(undefined),
});

/**
 * The month and day that Home shows. They are in the URL, so the plus button in
 * the app shell knows them too.
 */
export function useHomeDate() {
  const [search, setSearch] = useSearch(homeSearch);
  const { pathname } = useLocation();
  const now = today();
  const currentMonth = monthOf(now);

  const month = search.day
    ? monthOf(search.day)
    : (search.month ?? currentMonth);
  // The current month opens with today, an earlier one with all of its days.
  const selected = search.day ?? (month === currentMonth ? now : undefined);

  // Not one step back for every day looked at.
  const show = (day: string | undefined, newMonth?: string) =>
    setSearch(
      {
        day: day === now ? undefined : day,
        month: day || newMonth === currentMonth ? undefined : newMonth,
      },
      { replace: true },
    );

  return {
    month,
    selected,
    /** The day for a new expense: `undefined` stands for today. */
    newEntryDay:
      pathname !== routes.home || selected === now
        ? undefined
        : (selected ?? lastDayOf(month)),
    showMonth: (newMonth: string) => show(undefined, newMonth),
    /** Pressing the selected day of an earlier month shows the whole month again. */
    toggleDay: (day: string) =>
      day === search.day && month !== currentMonth
        ? show(undefined, month)
        : show(day),
  };
}
