import { createHash, randomBytes } from 'node:crypto';

export const SESSION_COOKIE = 'session';

const DAY_MS = 24 * 60 * 60 * 1000;
export const SESSION_LIFETIME_MS = 30 * DAY_MS;

/** 256 random bits, safe to put in a cookie. */
export const createSessionToken = (): string =>
  randomBytes(32).toString('base64url');

/**
 * What the database stores. A plain SHA-256 is enough because the token is
 * random: there is nothing to guess, unlike with a password.
 */
export const hashSessionToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
