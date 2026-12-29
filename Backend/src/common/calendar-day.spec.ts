import {
  calendarDaySchema,
  fromDatabaseDate,
  toDatabaseDate,
} from './calendar-day.js';

describe('calendar days', () => {
  it.each(['2026-01-01', '2026-12-31', '2028-02-29'])(
    'keeps %s the same day through the database type',
    (day) => {
      expect(fromDatabaseDate(toDatabaseDate(day))).toBe(day);
    },
  );

  it.each([
    '2026-02-29',
    '2026-13-01',
    '2026-1-1',
    '2026-01-01T00:00:00Z',
    '0000-01-01',
    '',
  ])('refuses "%s"', (day) => {
    expect(calendarDaySchema.safeParse(day).success).toBe(false);
  });
});
