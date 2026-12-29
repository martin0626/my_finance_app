import { z } from 'zod';

export const userSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
    displayName: z.string(),
    baseCurrency: z.string().length(3),
  })
  .meta({ id: 'User' });

export type User = z.infer<typeof userSchema>;
