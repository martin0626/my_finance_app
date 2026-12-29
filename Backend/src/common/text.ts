import { z } from 'zod';

/** Trimmed, non-empty text. Postgres cannot store a NUL character. */
export const textSchema = (maxLength: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .refine((text) => !text.includes('\0'), 'Must not contain NUL characters');
