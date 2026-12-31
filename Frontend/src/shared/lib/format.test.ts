import { dayToUtcDate } from './dates';
import {
  formatDay,
  formatDayTitle,
  formatMoney,
  formatMonth,
  formatMonthName,
  formatMonthTitle,
  formatNumber,
  formatShortDate,
  formatWeekdays,
  getMoneyParts,
} from './format';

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

it('puts a plus before money that came in', () => {
  const salary = { amountMinor: 210_000, currency: 'EUR', minorUnit: 2 };
  expect(formatMoney(salary, 'en', 'always')).toBe('+€2,100.00');
  expect(plain(formatMoney(salary, 'bg', 'always'))).toBe('+2100,00 €');
});

it('knows where the signs go while typing', () => {
  expect(getMoneyParts('EUR', 'en')).toEqual({
    before: '€',
    after: '',
    decimal: '.',
  });
  const { before, after, decimal } = getMoneyParts('EUR', 'bg');
  expect([before, plain(after), decimal]).toEqual(['', ' €', ',']);
});

describe('titles and names', () => {
  it('shows a day with its weekday, and another year', () => {
    const title = (day: string, language: 'en' | 'bg') =>
      formatDayTitle(day, '2026-12-30', language);
    expect(title('2026-12-28', 'en')).toBe('Monday 28 December');
    expect(title('2026-12-28', 'bg')).toBe('Понеделник, 28 декември');
    expect(title('2025-12-28', 'en')).toBe('Sunday 28 December 2025');
  });

  it('shows short dates, months and weekdays', () => {
    expect(formatShortDate('2026-11-14', 'en')).toBe('14 Nov 2026');
    expect(plain(formatShortDate('2026-11-14', 'bg'))).toBe('14.11.2026 г.');
    expect(formatMonthName('2026-11', 'bg')).toBe('ноември');
    expect(plain(formatMonthTitle('2026-11', 'bg'))).toBe('Ноември 2026 г.');
    expect(formatWeekdays('en')).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(formatWeekdays('bg')[0]).toBe('пн');
  });
});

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
