import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { DomainError } from '../../common/domain-error.js';
import type { Env } from '../../config/env.schema.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** CSRF protection: only our frontend may send requests that change state. */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly env: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const { method, headers } = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(method)) return true;
    // A missing Origin is refused too: browsers always send it here.
    if (headers.origin === this.env.get('FRONTEND_URL', { infer: true })) {
      return true;
    }
    throw new DomainError(
      'forbidden',
      'origin_not_allowed',
      'Requests from this origin are not allowed',
    );
  }
}
