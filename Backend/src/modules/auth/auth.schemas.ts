import { z } from 'zod';

/** Kept in a short-lived cookie between leaving for Google and coming back. */
export const signInAttemptSchema = z.object({
  state: z.string().min(1),
  nonce: z.string().min(1),
  codeVerifier: z.string().min(1),
});

export type SignInAttempt = z.infer<typeof signInAttemptSchema>;

/** The ID token claims we use. The library has validated the token itself. */
export const googleClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean(),
  name: z.string().optional(),
});

export type GoogleClaims = z.infer<typeof googleClaimsSchema>;
