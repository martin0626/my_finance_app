import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { DomainError } from './domain-error.js';

export const TIMEZONE_HEADER = 'X-Timezone';

/** The calendar day it is now in an IANA time zone, such as Europe/Sofia. */
export function todayIn(timeZone: string, now = new Date()): string {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat('en', {
      timeZone,
      calendar: 'iso8601',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    throw new DomainError(
      'invalid',
      'invalid_timezone',
      `${TIMEZONE_HEADER} must be an IANA time zone`,
    );
  }
  const parts = new Map(
    format.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return `${parts.get('year')}-${parts.get('month')}-${parts.get('day')}`;
}

/** The user's today, from the X-Timezone header. UTC without the header. */
export const Today = createParamDecorator(
  (_: unknown, context: ExecutionContext): string =>
    todayIn(
      context.switchToHttp().getRequest<Request>().get(TIMEZONE_HEADER) ||
        'UTC',
    ),
);

export function assertNotInFuture(day: string, today: string): void {
  // YYYY-MM-DD sorts by date.
  if (day <= today) return;
  throw new DomainError(
    'invalid',
    'date_in_future',
    'The date must not be in the future',
  );
}
