import { z } from 'zod';
import { calendarDaySchema } from '../../common/calendar-day.js';
import { amountMinorSchema, currencyCodeSchema } from '../../common/money.js';
import { textSchema } from '../../common/text.js';

export const accountTypeSchema = z.enum([
  'general',
  'cash',
  'bank',
  'savings',
  'investment',
]);

const nameSchema = textSchema(100);

export const createAccountSchema = z
  .strictObject({
    name: nameSchema,
    type: accountTypeSchema,
    currency: currencyCodeSchema,
    /** Leave out for an account that starts at zero. */
    openingBalance: z
      .strictObject({
        amountMinor: amountMinorSchema,
        occurredOn: calendarDaySchema,
      })
      .optional(),
  })
  .meta({ id: 'CreateAccount' });

export type CreateAccount = z.infer<typeof createAccountSchema>;

export const updateAccountSchema = z
  .strictObject({
    name: nameSchema,
    type: accountTypeSchema,
    archived: z.boolean(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update')
  .meta({ id: 'UpdateAccount' });

export type UpdateAccount = z.infer<typeof updateAccountSchema>;

export const listAccountsQuerySchema = z.strictObject({
  includeArchived: z.stringbool().default(false),
});

export type ListAccountsQuery = z.infer<typeof listAccountsQuerySchema>;

export const accountSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    type: accountTypeSchema,
    currency: currencyCodeSchema,
    /** Calculated from the transactions. */
    balanceMinor: z.int(),
    archived: z.boolean(),
  })
  .meta({ id: 'Account' });

export type Account = z.infer<typeof accountSchema>;

/** One user has a handful of accounts, so the list has no pagination. */
export const accountListSchema = z
  .object({ items: z.array(accountSchema) })
  .meta({ id: 'AccountList' });

export type AccountList = z.infer<typeof accountListSchema>;
