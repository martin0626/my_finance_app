import { z } from 'zod';
import { currencyCodeSchema } from '../../common/money.js';
import { monthSchema } from '../../common/month.js';

export const setBudgetSchema = z
  .strictObject({
    /** For one month, in the user's base currency. */
    amountMinor: z.int().positive(),
  })
  .meta({ id: 'SetBudget' });

export type SetBudget = z.infer<typeof setBudgetSchema>;

export const listBudgetsQuerySchema = z.strictObject({ month: monthSchema });

export type ListBudgetsQuery = z.infer<typeof listBudgetsQuerySchema>;

/** Applies to every month, past ones too, until it changes. */
export const budgetSchema = z
  .object({
    categoryId: z.uuid(),
    amountMinor: z.int(),
    currency: currencyCodeSchema,
  })
  .meta({ id: 'Budget' });

export type Budget = z.infer<typeof budgetSchema>;

/** One budget per category at most, so the list has no pagination. */
export const budgetListSchema = z
  .object({
    month: monthSchema,
    items: z.array(
      budgetSchema.extend({
        /** Expenses less refunds, subcategories included. */
        spentMinor: z.int(),
        /** Negative when more was spent than budgeted. */
        remainingMinor: z.int(),
      }),
    ),
  })
  .meta({ id: 'BudgetList' });

export type BudgetList = z.infer<typeof budgetListSchema>;
