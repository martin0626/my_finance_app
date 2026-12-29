import { z } from 'zod';

/** An amount in minor units (cents). Signed, never zero, never a fraction. */
export const amountMinorSchema = z
  .int()
  .refine((amount) => amount !== 0, 'Must not be zero');

export const currencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, 'Must be a 3-letter ISO 4217 code');

/** Converts a stored amount for the API, refusing to lose precision. */
export function toAmountMinor(value: bigint): number {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError('Amount is outside the safe integer range');
  }
  return amount;
}

/** Writes minor units as a decimal string: 1234 is "12.34" EUR, "1234" JPY. */
export function formatAmountMinor(
  amountMinor: number,
  minorUnit: number,
): string {
  const digits = String(Math.abs(amountMinor)).padStart(minorUnit + 1, '0');
  const split = digits.length - minorUnit;
  const fraction = digits.slice(split);
  return `${amountMinor < 0 ? '-' : ''}${digits.slice(0, split)}${fraction && `.${fraction}`}`;
}
