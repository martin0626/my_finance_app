import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as oidc from 'openid-client';
import type { Env } from '../../config/env.schema.js';
import {
  type GoogleClaims,
  googleClaimsSchema,
  type SignInAttempt,
} from './auth.schemas.js';

export const OIDC_PROVIDER = Symbol('OIDC_PROVIDER');

export interface OidcProvider {
  issuer: URL;
  /** Only for the fake provider in tests. */
  allowHttp: boolean;
}

export const googleProvider: OidcProvider = {
  issuer: new URL('https://accounts.google.com'),
  allowHttp: false,
};

/** Talks OpenID Connect to Google. Knows nothing about our users or sessions. */
@Injectable()
export class GoogleOidcClient {
  private configuration?: Promise<oidc.Configuration>;

  constructor(
    private readonly env: ConfigService<Env, true>,
    @Inject(OIDC_PROVIDER) private readonly provider: OidcProvider,
  ) {}

  async startSignIn(): Promise<{ url: URL; attempt: SignInAttempt }> {
    const attempt: SignInAttempt = {
      state: oidc.randomState(),
      nonce: oidc.randomNonce(),
      codeVerifier: oidc.randomPKCECodeVerifier(),
    };
    const url = oidc.buildAuthorizationUrl(await this.getConfiguration(), {
      redirect_uri: this.redirectUri,
      scope: 'openid email profile',
      state: attempt.state,
      nonce: attempt.nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(
        attempt.codeVerifier,
      ),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    return { url, attempt };
  }

  /** Trades the code for an ID token and returns its validated claims. */
  async finishSignIn(
    queryString: string,
    attempt: SignInAttempt,
  ): Promise<GoogleClaims> {
    // Built from config, not from the Host header, which a client controls.
    const callbackUrl = new URL(this.redirectUri);
    callbackUrl.search = queryString;

    const tokens = await oidc.authorizationCodeGrant(
      await this.getConfiguration(),
      callbackUrl,
      {
        expectedState: attempt.state,
        expectedNonce: attempt.nonce,
        pkceCodeVerifier: attempt.codeVerifier,
        idTokenExpected: true,
      },
    );
    return googleClaimsSchema.parse(tokens.claims());
  }

  private get redirectUri(): string {
    return this.env.get('GOOGLE_REDIRECT_URI', { infer: true });
  }

  /** Discovered on first use, so the API can start while Google is down. */
  private getConfiguration(): Promise<oidc.Configuration> {
    this.configuration ??= this.discover().catch((error: unknown) => {
      this.configuration = undefined; // try again next time
      throw error;
    });
    return this.configuration;
  }

  private discover(): Promise<oidc.Configuration> {
    return oidc.discovery(
      this.provider.issuer,
      this.env.get('GOOGLE_CLIENT_ID', { infer: true }),
      this.env.get('GOOGLE_CLIENT_SECRET', { infer: true }),
      undefined,
      {
        execute: [
          // Also check the ID token's signature, not only its claims.
          oidc.enableNonRepudiationChecks,
          ...(this.provider.allowHttp ? [oidc.allowInsecureRequests] : []),
        ],
      },
    );
  }
}
