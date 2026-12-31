import { type Language, useLanguage } from '../i18n';
import { addDays, dayToUtcDate, today } from './dates';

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
  /** `always` puts a plus before money that came in. */
  signDisplay: 'auto' | 'always' = 'auto',
): string {
  const format = new Intl.NumberFormat(locales[language], {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: minorUnit,
    maximumFractionDigits: minorUnit,
    signDisplay,
  });
  return format.format(toDecimalText(amountMinor, minorUnit));
}

export const formatNumber = (value: number, language: Language): string =>
  new Intl.NumberFormat(locales[language]).format(value);

/**
 * Where the currency sign goes while an amount is being typed: `€` before it in
 * English, ` €` after it in Bulgarian. And the decimal sign.
 */
export function getMoneyParts(currency: string, language: Language) {
  const parts = new Intl.NumberFormat(locales[language], {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 1,
  }).formatToParts(1);
  const isBefore =
    parts.findIndex(({ type }) => type === 'currency') <
    parts.findIndex(({ type }) => type === 'integer');
  const sign = parts
    .filter(({ type }) => type === 'currency' || type === 'literal')
    .map(({ value }) => value)
    .join('');
  return {
    before: isBefore ? sign : '',
    after: isBefore ? '' : sign,
    decimal: parts.find(({ type }) => type === 'decimal')?.value ?? '.',
  };
}

const formatDate = (
  day: string,
  language: Language,
  options: Intl.DateTimeFormatOptions,
): string =>
  new Intl.DateTimeFormat(locales[language], {
    ...options,
    timeZone: 'UTC',
  }).format(dayToUtcDate(day));

/** `2026-11-14` becomes "14 November". */
export const formatDay = (day: string, language: Language): string =>
  formatDate(day, language, { day: 'numeric', month: 'long' });

/** `2026-11-14` becomes "14 Nov 2026". */
export const formatShortDate = (day: string, language: Language): string =>
  formatDate(day, language, { dateStyle: 'medium' });

/** Bulgarian writes days and months in lower case, also where a title starts. */
const capitalize = (text: string, language: Language): string =>
  text.charAt(0).toLocaleUpperCase(locales[language]) + text.slice(1);

/**
 * A title for a day: "Monday 28 December". With the year when it isn't the year
 * of `today`.
 */
export const formatDayTitle = (
  day: string,
  today: string,
  language: Language,
): string => {
  const title = formatDate(day, language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
  });
  // The design has no comma in English. Bulgarian needs it.
  return capitalize(
    language === 'en' ? title.replace(',', '') : title,
    language,
  );
};

/** `2026-11` becomes "November", for the middle of a sentence. */
export const formatMonthName = (month: string, language: Language): string =>
  formatDate(`${month}-01`, language, { month: 'long' });

/** The seven short names, from Monday: "Mon". */
export const formatWeekdays = (language: Language): string[] =>
  Array.from({ length: 7 }, (_, index) =>
    // This day is a Monday.
    formatDate(addDays('2026-01-05', index), language, { weekday: 'short' }),
  );

/** `2026-11` becomes "November 2026". */
export const formatMonth = (month: string, language: Language): string =>
  formatDate(`${month}-01`, language, { month: 'long', year: 'numeric' });

export const formatMonthTitle = (month: string, language: Language): string =>
  capitalize(formatMonth(month, language), language);

/** The formatters in the language on screen. */
export function useFormat() {
  const { language } = useLanguage();
  return {
    money: (money: Money, signDisplay?: 'auto' | 'always') =>
      formatMoney(money, language, signDisplay),
    moneyParts: (currency: string) => getMoneyParts(currency, language),
    number: (value: number) => formatNumber(value, language),
    day: (day: string) => formatDay(day, language),
    shortDate: (day: string) => formatShortDate(day, language),
    dayTitle: (day: string) => formatDayTitle(day, today(), language),
    month: (month: string) => formatMonth(month, language),
    monthName: (month: string) => formatMonthName(month, language),
    monthTitle: (month: string) => formatMonthTitle(month, language),
    weekdays: () => formatWeekdays(language),
  };
}
