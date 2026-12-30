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

export type MonthlyReport = z.infer<typeof monthlyReportSchema>;
