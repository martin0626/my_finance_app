import { z } from 'zod';
import { calendarDaySchema } from './calendar-day.js';

/** A calendar month: `YYYY-MM`. Months compare and sort as text. */
export const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Must be a month, such as 2026-01')
  .refine((month) => month >= '1900-01', 'Must be 1900-01 or later');

export interface DayRange {
  /** First day to include. */
  from: string;
  /** Last day to include. */
  to: string;
}

const MAX_MONTHS = 60;

const isOrdered = ({ from, to }: DayRange) => from <= to;

export const dayRangeSchema = z
  .strictObject({ from: calendarDaySchema, to: calendarDaySchema })
  .refine(isOrdered, '`from` must not be after `to`');

/** Both months are included. */
export const monthRangeSchema = z
  .strictObject({ from: monthSchema, to: monthSchema })
  .refine(isOrdered, '`from` must not be after `to`')
  .refine(
    ({ from, to }) => monthNumber(to) - monthNumber(from) < MAX_MONTHS,
    `Must be at most ${MAX_MONTHS} months`,
  );

export type MonthRange = z.infer<typeof monthRangeSchema>;

export const monthOf = (day: string): string => day.slice(0, 7);

/** Every month in the range, oldest first. */
export function monthsIn({ from, to }: MonthRange): string[] {
  const first = monthNumber(from);
  return Array.from({ length: monthNumber(to) - first + 1 }, (_, i) =>
    toMonth(first + i),
  );
}

export function daysOf({ from, to }: MonthRange): DayRange {
  const [year, month] = split(to);
  // Day 0 of the next month is the last day of this one.
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from: `${from}-01`, to: `${to}-${lastDay}` };
}

const split = (month: string): [year: number, month: number] => [
  Number(month.slice(0, 4)),
  Number(month.slice(5)),
];

/** Counts months, so that they can be added and subtracted. */
function monthNumber(value: string): number {
  const [year, month] = split(value);
  return year * 12 + month - 1;
}

const toMonth = (number: number): string =>
  `${Math.floor(number / 12)}-${String((number % 12) + 1).padStart(2, '0')}`;
