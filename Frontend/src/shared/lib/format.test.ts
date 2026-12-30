import { dayToUtcDate } from './dates';
import { formatDay, formatMoney, formatMonth, formatNumber } from './format';

/** Intl puts no-break spaces in numbers. Plain ones are easier to read here. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('formatMoney', () => {
  it.each([
    [3580, 'EUR', 2, '€35.80', '35,80 €'],
    [-2855, 'EUR', 2, '-€28.55', '-28,55 €'],
    [5, 'EUR', 2, '€0.05', '0,05 €'],
    [0, 'EUR', 2, '€0.00', '0,00 €'],
    [123456789, 'EUR', 2, '€1,234,567.89', '1 234 567,89 €'],
    [1400, 'USD', 2, '$14.00', '14,00 $'],
    [500, 'JPY', 0, '¥500', '500 ¥'],
    // The largest amount the API sends. Any division would lose its last cents.
    [
      Number.MAX_SAFE_INTEGER,
      'EUR',
      2,
      '€90,071,992,547,409.91',
      '90 071 992 547 409,91 €',
    ],
  ])('shows %i %s', (amountMinor, currency, minorUnit, en, bg) => {
    const money = { amountMinor, currency, minorUnit };
    expect(plain(formatMoney(money, 'en'))).toBe(en);
    expect(plain(formatMoney(money, 'bg'))).toBe(bg);
  });
});

it.each([35.8, Number.NaN])(
  'refuses %d, which is not minor units',
  (amount) => {
    const money = { amountMinor: amount, currency: 'EUR', minorUnit: 2 };
    expect(() => formatMoney(money, 'en')).toThrow(RangeError);
  },
);

describe('dates and numbers', () => {
  it('shows a day and a month', () => {
    expect(formatDay('2026-11-14', 'en')).toBe('14 November');
    expect(formatDay('2026-11-14', 'bg')).toBe('14 ноември');
    expect(formatMonth('2026-11', 'en')).toBe('November 2026');
    expect(plain(formatMonth('2026-11', 'bg'))).toBe('ноември 2026 г.');
  });

  it('keeps the first and last day of a month where they are', () => {
    expect(formatDay('2026-01-01', 'en')).toBe('1 January');
    expect(formatDay('2026-12-31', 'en')).toBe('31 December');
  });

  it('refuses text that is not a day', () => {
    expect(() => dayToUtcDate('14.11.2026')).toThrow(RangeError);
  });

  it('shows a number', () => {
    expect(formatNumber(1234567.5, 'en')).toBe('1,234,567.5');
    expect(plain(formatNumber(1234567.5, 'bg'))).toBe('1 234 567,5');
  });
});
