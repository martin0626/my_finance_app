// Days are `YYYY-MM-DD` and months `YYYY-MM`. Both compare and sort as text.

/**
 * Turns `YYYY-MM-DD` into a Date at midnight UTC, only to hand it to `Intl` with
 * `timeZone: 'UTC'`. That way the day never shifts with the user's time zone.
 */
export function dayToUtcDate(day: string): Date {
  const [, year, month, date] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day) ?? [];
  if (!year || !month || !date) throw new RangeError(`Not a day: ${day}`);
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(date)));
}

const utcDateToDay = (date: Date): string => date.toISOString().slice(0, 10);

/** Whether it is a day that exists: not `2026-02-30`. The API starts at 1900. */
export const isDay = (text: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) &&
  text >= '1900-01-01' &&
  utcDateToDay(dayToUtcDate(text)) === text;

export const isMonth = (text: string): boolean => isDay(`${text}-01`);

/** The user's local day. */
export function today(): string {
  const now = new Date();
  return [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export const monthOf = (day: string): string => day.slice(0, 7);

export function addDays(day: string, count: number): string {
  const date = dayToUtcDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return utcDateToDay(date);
}

export function addMonths(month: string, count: number): string {
  const date = dayToUtcDate(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return monthOf(utcDateToDay(date));
}

export const firstDayOf = (month: string): string => `${month}-01`;

export const lastDayOf = (month: string): string =>
  addDays(firstDayOf(addMonths(month, 1)), -1);

/**
 * The days of a month in weeks that start on Monday. `null` fills the places
 * before the first and after the last day.
 */
export function weeksOf(month: string): (string | null)[][] {
  const first = firstDayOf(month);
  // Sunday is 0 in JavaScript, and the last day of the week here.
  const before = (dayToUtcDate(first).getUTCDay() + 6) % 7;
  const count = Number(lastDayOf(month).slice(8));
  const weekCount = Math.ceil((before + count) / 7);
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (__, weekday) => {
      const index = week * 7 + weekday - before;
      return index >= 0 && index < count ? addDays(first, index) : null;
    }),
  );
}
