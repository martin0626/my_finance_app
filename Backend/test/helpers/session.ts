import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/database/prisma.service.js';
import {
  createSessionToken,
  hashSessionToken,
  SESSION_COOKIE,
  SESSION_LIFETIME_MS,
} from '../../src/modules/auth/session-token.js';
import type { TestApp } from './app.js';

interface Options {
  expiresAt?: Date;
}

/**
 * Creates a user with a session directly in the database, without Google.
 * Every call makes a new user, so tests don't see each other's data.
 */
export async function createSignedInUser(
  app: TestApp,
  { expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS) }: Options = {},
) {
  const id = randomUUID();
  const token = createSessionToken();
  const user = await app.get(PrismaService).user.create({
    data: {
      googleSub: id,
      email: `${id}@example.com`,
      displayName: 'Test User',
      sessions: { create: { tokenHash: hashSessionToken(token), expiresAt } },
    },
  });
  return { user, cookie: `${SESSION_COOKIE}=${token}` };
}
