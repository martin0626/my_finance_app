import {
  addDays,
  addMonths,
  isDay,
  isMonth,
  lastDayOf,
  today,
  weeksOf,
} from './dates';

afterEach(() => vi.useRealTimers());

it.each([
  ['2026-02-28', true],
  ['2028-02-29', true],
  ['2026-02-29', false],
  ['2026-13-01', false],
  ['2026-1-1', false],
  ['1899-12-31', false],
  ['0000-00-00', false],
  ['', false],
])('knows whether %j is a day', (text, expected) => {
  expect(isDay(text)).toBe(expected);
});

it('knows whether a text is a month', () => {
  expect(isMonth('2026-12')).toBe(true);
  expect(isMonth('2026-00')).toBe(false);
  expect(isMonth('2026-12-01')).toBe(false);
});

it('takes today from the local clock', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // One minute after local midnight, whatever the time zone of this machine is.
  vi.setSystemTime(new Date(2026, 0, 5, 0, 1));
  expect(today()).toBe('2026-01-05');
  vi.setSystemTime(new Date(2026, 0, 4, 23, 59));
  expect(today()).toBe('2026-01-04');
});

it('adds days and months across years and clock changes', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2026-01', -1)).toBe('2025-12');
  expect(lastDayOf('2028-02')).toBe('2028-02-29');
});

describe('weeksOf', () => {
  it('starts on Monday and fills the empty places', () => {
    const weeks = weeksOf('2026-12');
    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(weeks[4]?.slice(3)).toEqual(['2026-12-31', null, null, null]);
  });

  it.each([
    ['2026-11', 6],
    ['2027-02', 4],
    ['2026-06', 5],
  ])('gives %s as many weeks as it needs', (month, count) => {
    expect(weeksOf(month)).toHaveLength(count);
  });
});
