import { z } from 'zod';
import { calendarDaySchema } from '../../common/calendar-day.js';
import { currencyCodeSchema } from '../../common/money.js';
import { noteSchema } from './transactions.schemas.js';

/** The direction is in the accounts, so the amounts have no sign. */
const transferAmountSchema = z.int().positive();

export const createTransferSchema = z
  .strictObject({
    fromAccountId: z.uuid(),
    toAccountId: z.uuid(),
    /** What leaves the first account, in its currency. */
    amountMinor: transferAmountSchema,
    /**
     * What arrives, in the currency of the second account. Required when the
     * currencies differ, and not allowed when they are the same.
     */
    receivedAmountMinor: transferAmountSchema.optional(),
    occurredOn: calendarDaySchema,
    note: noteSchema.optional(),
  })
  .meta({ id: 'CreateTransfer' });

export type CreateTransfer = z.infer<typeof createTransferSchema>;

export const updateTransferSchema = z
  .strictObject({
    fromAccountId: z.uuid(),
    toAccountId: z.uuid(),
    amountMinor: transferAmountSchema,
    /** Only when the currencies differ. */
    receivedAmountMinor: transferAmountSchema,
    occurredOn: calendarDaySchema,
    note: noteSchema.nullable(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update')
  .meta({ id: 'UpdateTransfer' });

export type UpdateTransfer = z.infer<typeof updateTransferSchema>;

export const transferSchema = z
  .object({
    id: z.uuid(),
    fromAccountId: z.uuid(),
    toAccountId: z.uuid(),
    amountMinor: z.int(),
    currency: currencyCodeSchema,
    /** Equal to `amountMinor` when the currencies are the same. */
    receivedAmountMinor: z.int(),
    receivedCurrency: currencyCodeSchema,
    occurredOn: z.iso.date(),
    note: z.string().nullable(),
  })
  .meta({ id: 'Transfer' });

export type Transfer = z.infer<typeof transferSchema>;
