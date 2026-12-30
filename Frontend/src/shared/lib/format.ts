import { type Language, useLanguage } from '../i18n';
import { dayToUtcDate } from './dates';

const locales = { en: 'en-IE', bg: 'bg-BG' } as const;

export interface Money {
  /** Integer in minor units, such as cents. */
  amountMinor: number;
  /** ISO 4217 code. */
  currency: string;
  /** The currency's number of decimals: 2 for EUR, 0 for JPY. */
  minorUnit: number;
}

/**
 * 3580 cents become the text "3580e-2", which Intl reads exactly. Dividing by 100
 * would make a float.
 */
function toDecimalText(amountMinor: number, minorUnit: number): `${number}` {
  const text = `${amountMinor}e-${minorUnit}`;
  if (!isDecimalText(text))
    throw new RangeError('Not an amount in minor units');
  return text;
}

const isDecimalText = (text: string): text is `${number}` =>
  /^-?\d+e-\d+$/.test(text);

export function formatMoney(
  { amountMinor, currency, minorUnit }: Money,
  language: Language,
): string {
  const format = new Intl.NumberFormat(locales[language], {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: minorUnit,
    maximumFractionDigits: minorUnit,
  });
  return format.format(toDecimalText(amountMinor, minorUnit));
}

export const formatNumber = (value: number, language: Language): string =>
  new Intl.NumberFormat(locales[language]).format(value);

/** `2026-11-14` becomes "14 November". */
export const formatDay = (day: string, language: Language): string =>
  new Intl.DateTimeFormat(locales[language], {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(dayToUtcDate(day));

/** `2026-11` becomes "November 2026". */
export const formatMonth = (month: string, language: Language): string =>
  new Intl.DateTimeFormat(locales[language], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dayToUtcDate(`${month}-01`));

/** The formatters in the language on screen. */
export function useFormat() {
  const { language } = useLanguage();
  return {
    money: (money: Money) => formatMoney(money, language),
    number: (value: number) => formatNumber(value, language),
    day: (day: string) => formatDay(day, language),
    month: (month: string) => formatMonth(month, language),
  };
}
