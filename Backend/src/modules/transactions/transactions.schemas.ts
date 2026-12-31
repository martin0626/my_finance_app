import { z } from 'zod';
import { calendarDaySchema } from '../../common/calendar-day.js';
import { amountMinorSchema, currencyCodeSchema } from '../../common/money.js';
import { cursorSchema, limitSchema } from '../../common/pagination.js';
import { textSchema } from '../../common/text.js';

export const transactionKindSchema = z.enum([
  'income',
  'expense',
  'transfer',
  'adjustment',
]);

export const noteSchema = textSchema(500);

/** What a purchase abroad cost there. Has the sign of the transaction. */
const originalAmountSchema = z.strictObject({
  amountMinor: amountMinorSchema,
  currency: currencyCodeSchema,
});

export type OriginalAmount = z.infer<typeof originalAmountSchema>;

export const createTransactionSchema = z
  .strictObject({
    accountId: z.uuid(),
    categoryId: z.uuid(),
    kind: z.enum(['income', 'expense']),
    /**
     * Signed, in the currency of the account. Income is positive and expenses
     * are negative. A refund is a positive expense.
     */
    amountMinor: amountMinorSchema,
    occurredOn: calendarDaySchema,
    note: noteSchema.optional(),
    original: originalAmountSchema.optional(),
  })
  .meta({ id: 'CreateTransaction' });

export type CreateTransaction = z.infer<typeof createTransactionSchema>;

export const updateTransactionSchema = z
  .strictObject({
    accountId: z.uuid(),
    categoryId: z.uuid(),
    amountMinor: amountMinorSchema,
    occurredOn: calendarDaySchema,
    note: noteSchema.nullable(),
    original: originalAmountSchema.nullable(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update')
  .meta({ id: 'UpdateTransaction' });

export type UpdateTransaction = z.infer<typeof updateTransactionSchema>;

export const listTransactionsQuerySchema = z.strictObject({
  /** First day to include. */
  from: calendarDaySchema.optional(),
  /** Last day to include. */
  to: calendarDaySchema.optional(),
  accountId: z.uuid().optional(),
  /** Includes the subcategories of this category. */
  categoryId: z.uuid().optional(),
  kind: transactionKindSchema.optional(),
  /** Text to find in the note, in any case. */
  search: textSchema(100).optional(),
  /**
   * With `search`: also find everything in these categories, whatever the note
   * says. The app knows their translated names, so it does the matching. Repeat
   * the parameter for more than one.
   */
  searchCategoryId: z
    .union([z.uuid().transform((id) => [id]), z.array(z.uuid()).max(200)])
    .optional(),
  limit: limitSchema,
  /** `nextCursor` of the previous page. */
  cursor: cursorSchema.optional(),
});

export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;

export const transactionSchema = z
  .object({
    id: z.uuid(),
    accountId: z.uuid(),
    /** Only income and expenses have a category. */
    categoryId: z.uuid().nullable(),
    /** Set on both sides of a transfer, which change through `/transfers`. */
    transferId: z.uuid().nullable(),
    kind: transactionKindSchema,
    amountMinor: z.int(),
    /** The currency of the account. */
    currency: currencyCodeSchema,
    occurredOn: z.iso.date(),
    note: z.string().nullable(),
    original: z
      .object({ amountMinor: z.int(), currency: currencyCodeSchema })
      .nullable(),
  })
  .meta({ id: 'Transaction' });

export type Transaction = z.infer<typeof transactionSchema>;

export const frequentQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(20).default(3),
});

export type FrequentQuery = z.infer<typeof frequentQuerySchema>;

/** What the user often buys, to fill in a new expense. */
export const frequentExpensesSchema = z
  .object({
    /** Most repeated first. */
    items: z.array(
      z.object({
        accountId: z.uuid(),
        categoryId: z.uuid(),
        /** Negative, like every expense. */
        amountMinor: z.int(),
        currency: currencyCodeSchema,
        note: z.string().nullable(),
      }),
    ),
  })
  .meta({ id: 'FrequentExpenses' });

export type FrequentExpenses = z.infer<typeof frequentExpensesSchema>;

export const transactionPageSchema = z
  .object({
    items: z.array(transactionSchema),
    /** `null` on the last page. */
    nextCursor: z.string().nullable(),
  })
  .meta({ id: 'TransactionPage' });

export type TransactionPage = z.infer<typeof transactionPageSchema>;
