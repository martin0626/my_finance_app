import { z } from 'zod';

/** A business date: `YYYY-MM-DD`, with no time and no time zone. */
export const calendarDaySchema = z.iso
  .date()
  .refine((day) => day >= '1900-01-01', 'Must be 1900-01-01 or later');

/** `@db.Date` columns use the UTC day of a Date, so stay in UTC both ways. */
export const toDatabaseDate = (day: string): Date =>
  new Date(`${day}T00:00:00.000Z`);

export const fromDatabaseDate = (date: Date): string =>
  date.toISOString().slice(0, 10);
