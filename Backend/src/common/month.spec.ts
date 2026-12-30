import {
  dayRangeSchema,
  daysOf,
  monthOf,
  monthRangeSchema,
  monthsIn,
} from './month.js';

describe('months', () => {
  it('lists every month in a range, across years', () => {
    expect(monthsIn({ from: '2025-11', to: '2026-02' })).toEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
    expect(monthsIn({ from: '2026-12', to: '2026-12' })).toEqual(['2026-12']);
  });

  it.each([
    ['2026-01', '2026-01-31'],
    ['2026-02', '2026-02-28'],
    ['2028-02', '2028-02-29'],
    ['2026-12', '2026-12-31'],
  ])('ends %s on %s', (month, lastDay) => {
    expect(daysOf({ from: month, to: month })).toEqual({
      from: `${month}-01`,
      to: lastDay,
    });
    expect(monthOf(lastDay)).toBe(month);
  });

  it.each([
    [{ from: '2026-01', to: '2030-12' }, true],
    [{ from: '2026-01', to: '2031-01' }, false],
    [{ from: '2026-02', to: '2026-01' }, false],
    [{ from: '2026-13', to: '2027-01' }, false],
    [{ from: '2026-1', to: '2026-02' }, false],
    [{ from: '1899-12', to: '1900-01' }, false],
  ])('accepts the month range %j: %s', (range, valid) => {
    expect(monthRangeSchema.safeParse(range).success).toBe(valid);
  });

  it('refuses a day range that ends before it starts', () => {
    const day = '2026-01-02';
    expect(dayRangeSchema.safeParse({ from: day, to: day }).success).toBe(true);
    expect(
      dayRangeSchema.safeParse({ from: day, to: '2026-01-01' }).success,
    ).toBe(false);
  });
});
