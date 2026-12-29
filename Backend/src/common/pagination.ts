import { z } from 'zod';
import { calendarDaySchema } from './calendar-day.js';

/** The last item of a page in a list sorted by day, then id. */
const positionSchema = z.tuple([calendarDaySchema, z.uuid()]);

export interface Position {
  occurredOn: string;
  id: string;
}

export const encodeCursor = ({ occurredOn, id }: Position): string =>
  Buffer.from(JSON.stringify([occurredOn, id])).toString('base64url');

/** Opaque to clients. Anything we didn't make ourselves is refused. */
export const cursorSchema = z
  .string()
  .transform((cursor, context): Position => {
    try {
      const [occurredOn, id] = positionSchema.parse(
        JSON.parse(Buffer.from(cursor, 'base64url').toString()),
      );
      return { occurredOn, id };
    } catch {
      context.addIssue({ code: 'custom', message: 'Not a valid cursor' });
      return z.NEVER;
    }
  });

export const limitSchema = z.coerce.number().int().min(1).max(100).default(50);
