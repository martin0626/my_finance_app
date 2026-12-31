import { z } from 'zod';
import { currencyCodeSchema } from '../../common/money.js';
import { monthSchema } from '../../common/month.js';

export const monthlyReportSchema = z
  .object({
    /** The user's base currency. */
    currency: currencyCodeSchema,
    /** Oldest first, one for every month in the range. */
    items: z.array(
      z.object({
        month: monthSchema,
        incomeMinor: z.int(),
        /** Positive. Negative only when refunds exceed the expenses. */
        spendingMinor: z.int(),
        /**
         * Net transfers into savings and investment accounts. Negative when
         * more was taken out than put in.
         */
        savingsMinor: z.int(),
      }),
    ),
  })
  .meta({ id: 'MonthlyReport' });

const categorySpendingSchema = z.object({
  categoryId: z.uuid(),
  name: z.string(),
  archived: z.boolean(),
  totalMinor: z.int(),
});

export const spendingReportSchema = z
  .object({
    /** The user's base currency. */
    currency: currencyCodeSchema,
    /** Expenses less refunds. The sum of the items. */
    totalMinor: z.int(),
    /** Categories with spending in the range, largest first. */
    items: z.array(
      categorySpendingSchema.extend({
        /**
         * Already part of the total of this category, which can have more: what
         * was spent on the category itself.
         */
        subcategories: z.array(categorySpendingSchema),
      }),
    ),
  })
  .meta({ id: 'SpendingReport' });

export const dailyTotalsQuerySchema = z.strictObject({ month: monthSchema });

export type DailyTotalsQuery = z.infer<typeof dailyTotalsQuerySchema>;

export const dailyTotalsSchema = z
  .object({
    /** The user's base currency. */
    currency: currencyCodeSchema,
    month: monthSchema,
    /** Expenses less refunds. The sum of the items. */
    totalMinor: z.int(),
    /** Only days with expenses or refunds, oldest first. */
    items: z.array(
      z.object({
        day: z.iso.date(),
        /** Positive. Negative only when refunds exceed the expenses. */
        spentMinor: z.int(),
      }),
    ),
  })
  .meta({ id: 'DailyTotals' });

export type DailyTotals = z.infer<typeof dailyTotalsSchema>;

export const netWorthReportSchema = z
  .object({
    /** The user's base currency. */
    currency: currencyCodeSchema,
    /** The sum of all account balances, future transactions included. */
    currentMinor: z.int(),
    /** At the end of every month in the range, oldest first. */
    items: z.array(z.object({ month: monthSchema, netWorthMinor: z.int() })),
  })
  .meta({ id: 'NetWorthReport' });

export type NetWorthReport = z.infer<typeof netWorthReportSchema>;

export type SpendingReport = z.infer<typeof spendingReportSchema>;

export type MonthlyReport = z.infer<typeof monthlyReportSchema>;
