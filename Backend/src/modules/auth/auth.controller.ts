import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiFoundResponse, ApiNoContentResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { readCookie } from '../../common/cookies.js';
import { DomainError } from '../../common/domain-error.js';
import { describeUnexpectedError } from '../../common/error.filter.js';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import type { Env } from '../../config/env.schema.js';
import { type User, userSchema } from '../users/users.schemas.js';
import { UsersService } from '../users/users.service.js';
import { signInAttemptSchema } from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import { CurrentSession } from './current-session.decorator.js';
import { GoogleOidcClient } from './google-oidc.client.js';
import { Public } from './public.decorator.js';
import { SESSION_COOKIE, SESSION_LIFETIME_MS } from './session-token.js';
import type { Session } from './sessions.repository.js';

const ATTEMPT_COOKIE = 'sign_in_attempt';
const ATTEMPT_LIFETIME_MS = 10 * 60 * 1000;

const SignInRateLimit = () => Throttle({ default: { limit: 20, ttl: 60_000 } });

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  private readonly frontendUrl: string;
  private readonly sessionCookie: CookieOptions;
  private readonly attemptCookie: CookieOptions;

  constructor(
    env: ConfigService<Env, true>,
    private readonly google: GoogleOidcClient,
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {
    this.frontendUrl = env.get('FRONTEND_URL', { infer: true });
    const common: CookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.get('NODE_ENV', { infer: true }) === 'production',
    };
    this.sessionCookie = { ...common, path: '/api' };
    this.attemptCookie = { ...common, path: '/api/v1/auth/google' };
  }

  @Get('google')
  @Public()
  @SignInRateLimit()
  @ApiFoundResponse({ description: 'To the Google sign-in page' })
  async start(@Res() response: Response): Promise<void> {
    try {
      const { url, attempt } = await this.google.startSignIn();
      response.cookie(ATTEMPT_COOKIE, JSON.stringify(attempt), {
        ...this.attemptCookie,
        maxAge: ATTEMPT_LIFETIME_MS,
      });
      response.redirect(url.href);
    } catch (error) {
      this.redirectFailure(response, error);
    }
  }

  @Get('google/callback')
  @Public()
  @SignInRateLimit()
  @ApiFoundResponse({
    description:
      'To the frontend, or to /sign-in?error= not_allowed or sign_in_failed',
  })
  async callback(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    // One attempt, one use, whatever the outcome.
    response.clearCookie(ATTEMPT_COOKIE, this.attemptCookie);
    try {
      const attempt = signInAttemptSchema.parse(
        JSON.parse(readCookie(request, ATTEMPT_COOKIE) ?? 'null'),
      );
      const query = new URL(request.originalUrl, this.frontendUrl).search;
      const claims = await this.google.finishSignIn(query, attempt);
      const token = await this.auth.signIn(claims);
      response.cookie(SESSION_COOKIE, token, {
        ...this.sessionCookie,
        maxAge: SESSION_LIFETIME_MS,
      });
      response.redirect(this.frontendUrl);
    } catch (error) {
      this.redirectFailure(response, error);
    }
  }

  @Get('me')
  @ResponseSchema(userSchema)
  me(@CurrentSession() session: Session): Promise<User> {
    return this.users.get(session.userId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'The session has ended' })
  async logout(
    @CurrentSession() session: Session,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.signOut(session);
    response.clearCookie(SESSION_COOKIE, this.sessionCookie);
  }

  /** The browser is on our URL here, so send the user back, not a JSON error. */
  private redirectFailure(response: Response, error: unknown): void {
    this.logger.warn({
      msg: 'Sign-in failed',
      error: describeUnexpectedError(error),
    });
    const notAllowed =
      error instanceof DomainError && error.code === 'sign_in_not_allowed';
    const url = new URL('/sign-in', this.frontendUrl);
    url.searchParams.set(
      'error',
      notAllowed ? 'not_allowed' : 'sign_in_failed',
    );
    response.redirect(url.href);
  }
}
