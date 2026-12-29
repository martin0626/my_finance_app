import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainError } from '../../common/domain-error.js';
import type { Env } from '../../config/env.schema.js';
import { PrismaService } from '../../database/prisma.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { UsersService } from '../users/users.service.js';
import type { GoogleClaims } from './auth.schemas.js';
import {
  createSessionToken,
  hashSessionToken,
  SESSION_LIFETIME_MS,
} from './session-token.js';
import { type Session, SessionsRepository } from './sessions.repository.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly env: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly categories: CategoriesService,
    private readonly sessions: SessionsRepository,
  ) {}

  /** Returns the token of a new session. */
  async signIn(claims: GoogleClaims): Promise<string> {
    this.assertMaySignIn(claims);

    const token = createSessionToken();
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const user = await this.users.saveFromGoogle(
        {
          googleSub: claims.sub,
          email: claims.email,
          displayName: claims.name?.trim() || claims.email,
        },
        tx,
      );
      await this.categories.ensureDefaults(user.id, tx);
      await this.sessions.deleteExpired(user.id, now, tx);
      await this.sessions.create(
        user.id,
        {
          tokenHash: hashSessionToken(token),
          expiresAt: new Date(now.getTime() + SESSION_LIFETIME_MS),
        },
        tx,
      );
    });
    return token;
  }

  findSession(token: string): Promise<Session | null> {
    return this.sessions.findActive(hashSessionToken(token), new Date());
  }

  signOut(session: Session): Promise<void> {
    return this.sessions.delete(session.userId, session.id);
  }

  private assertMaySignIn({ email, email_verified }: GoogleClaims): void {
    const allowed = this.env.get('ALLOWED_EMAILS', { infer: true });
    if (!email_verified || !allowed.includes(email.toLowerCase())) {
      throw new DomainError(
        'forbidden',
        'sign_in_not_allowed',
        'This account may not sign in',
      );
    }
  }
}
