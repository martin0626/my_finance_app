import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestWithSession } from './session.guard.js';
import type { Session } from './sessions.repository.js';

/** The session of the request. The only place a `userId` may come from. */
export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext): Session => {
    const { session } = context.switchToHttp().getRequest<RequestWithSession>();
    if (!session) throw new Error('@CurrentSession() used on a public route');
    return session;
  },
);
