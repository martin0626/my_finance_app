import { z } from 'zod';
import { currencyCodeSchema } from '../../common/money.js';

export const currencySchema = z
  .object({
    code: currencyCodeSchema,
    name: z.string(),
    /** Number of decimals. */
    minorUnit: z.int().nonnegative(),
  })
  .meta({ id: 'Currency' });

export type Currency = z.infer<typeof currencySchema>;

/** A fixed, short list, so it has no pagination. */
export const currencyListSchema = z
  .object({ items: z.array(currencySchema) })
  .meta({ id: 'CurrencyList' });

export type CurrencyList = z.infer<typeof currencyListSchema>;
