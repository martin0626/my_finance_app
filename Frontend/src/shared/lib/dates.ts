/**
 * Turns `YYYY-MM-DD` into a Date at midnight UTC, only to hand it to `Intl` with
 * `timeZone: 'UTC'`. That way the day never shifts with the user's time zone.
 */
export function dayToUtcDate(day: string): Date {
  const [, year, month, date] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day) ?? [];
  if (!year || !month || !date) throw new RangeError(`Not a day: ${day}`);
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(date)));
}
