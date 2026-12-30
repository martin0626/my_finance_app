import { DomainError } from '../../common/domain-error.js';
import { toAmountMinor } from '../../common/money.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { Currency } from './currencies.schemas.js';

/**
 * Units of each currency for 1 EUR. Fixed on purpose: the app is used in EUR,
 * so approximate totals for the others are enough. These are the ECB rates of
 * 2026-12-29, except BGN, which has an official fixed rate. Strings, because a
 * rate is a decimal and not a float.
 */
const RATES_PER_EUR: Partial<Record<string, string>> = {
  EUR: '1',
  USD: '1.0662',
  GBP: '0.83415',
  CHF: '0.9242',
  BGN: '1.95583',
};

// The default of 20 digits is too few for a large amount times a rate.
const Decimal = Prisma.Decimal.clone({ precision: 40 });

type ConversionCurrency = Pick<Currency, 'code' | 'minorUnit'>;

/** Converts through EUR, and rounds half away from zero once, at the end. */
export function convertAmount(
  amountMinor: number,
  from: ConversionCurrency,
  to: ConversionCurrency,
): number {
  if (from.code === to.code) return amountMinor;

  const converted = new Decimal(amountMinor)
    .times(ratePerEur(to.code))
    .times(new Decimal(10).pow(to.minorUnit))
    .dividedBy(
      new Decimal(ratePerEur(from.code)).times(
        new Decimal(10).pow(from.minorUnit),
      ),
    )
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  return toAmountMinor(BigInt(converted.toFixed()));
}

function ratePerEur(code: string): string {
  const rate = RATES_PER_EUR[code];
  if (rate === undefined) {
    throw new DomainError(
      'invalid',
      'exchange_rate_missing',
      `There is no exchange rate for ${code}`,
    );
  }
  return rate;
}
