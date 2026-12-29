import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { readCookie } from '../../common/cookies.js';
import { DomainError } from '../../common/domain-error.js';
import { AuthService } from './auth.service.js';
import { IS_PUBLIC } from './public.decorator.js';
import { SESSION_COOKIE } from './session-token.js';
import type { Session } from './sessions.repository.js';

export type RequestWithSession = Request & { session?: Session };

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithSession>();
    const token = readCookie(request, SESSION_COOKIE);
    const session = token ? await this.auth.findSession(token) : null;
    if (!session) {
      throw new DomainError(
        'unauthenticated',
        'unauthenticated',
        'Sign in first',
      );
    }
    request.session = session;
    return true;
  }
}
