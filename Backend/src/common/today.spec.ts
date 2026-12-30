import { DomainError } from './domain-error.js';
import { assertNotInFuture, todayIn } from './today.js';

describe('today', () => {
  it.each([
    ['UTC', '2026-12-31'],
    ['Europe/Sofia', '2027-01-01'],
    ['America/New_York', '2026-12-31'],
  ])('is the local day in %s', (timeZone, day) => {
    expect(todayIn(timeZone, new Date('2026-12-31T22:30:00Z'))).toBe(day);
  });

  it('refuses an unknown time zone', () => {
    expect(() => todayIn('Mars/Olympus')).toThrow(DomainError);
  });

  it('allows today and earlier, but not tomorrow', () => {
    expect(() => assertNotInFuture('2026-12-30', '2026-12-31')).not.toThrow();
    expect(() => assertNotInFuture('2026-12-31', '2026-12-31')).not.toThrow();
    expect(() => assertNotInFuture('2027-01-01', '2026-12-31')).toThrow(
      DomainError,
    );
  });
});
