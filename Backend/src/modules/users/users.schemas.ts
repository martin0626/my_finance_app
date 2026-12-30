import { z } from 'zod';

export const languageSchema = z.enum(['en', 'bg']);

export const themeSchema = z.enum(['system', 'light', 'dark']);

export const userSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
    displayName: z.string(),
    baseCurrency: z.string().length(3),
    language: languageSchema,
    theme: themeSchema,
  })
  .meta({ id: 'User' });

export type User = z.infer<typeof userSchema>;

/** Email and name come from Google at every sign-in, so they can't change here. */
export const updateUserSchema = z
  .strictObject({
    language: languageSchema,
    theme: themeSchema,
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update')
  .meta({ id: 'UpdateUser' });

export type UpdateUser = z.infer<typeof updateUserSchema>;
