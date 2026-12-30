import { z } from 'zod';

/** `error` comes from the backend, when signing in with Google didn't work. */
export const signInSearch = z.object({
  error: z.enum(['not_allowed', 'sign_in_failed']).optional().catch(undefined),
  returnTo: z.string().optional().catch(undefined),
});
