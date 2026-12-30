import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service.js';
import { OIDC_PROVIDER } from '../src/modules/auth/google-oidc.client.js';
import { hashSessionToken } from '../src/modules/auth/session-token.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import { startFakeOidcProvider } from './helpers/fake-oidc-provider.js';
import { createSignedInUser } from './helpers/session.js';
import { testEnv } from './test-env.js';

const FRONTEND = testEnv.FRONTEND_URL;
const FAILURE = `${FRONTEND}/sign-in?error=sign_in_failed`;
const NOT_ALLOWED = `${FRONTEND}/sign-in?error=not_allowed`;

describe('Auth (e2e)', () => {
  let provider: Awaited<ReturnType<typeof startFakeOidcProvider>>;
  let app: TestApp;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());

  const allowedUser = () => ({
    sub: randomUUID(),
    email: 'allowed@example.com',
    email_verified: true,
    name: 'Allowed User',
  });

  /** `name=value` of a cookie the response sets, plus its attributes. */
  const readCookie = (response: request.Response, name: string) => {
    const header = response.headers['set-cookie'] as unknown as
      string[] | undefined;
    const cookie = header?.find((value) => value.startsWith(`${name}=`));
    return cookie
      ? { pair: cookie.split(';')[0] ?? '', full: cookie }
      : undefined;
  };

  const start = async () => {
    const response = await http().get('/api/v1/auth/google').expect(302);
    return {
      location: response.headers.location ?? '',
      attempt: readCookie(response, 'sign_in_attempt')!,
    };
  };

  const callback = (query: object, cookie?: string) => {
    const pending = http().get('/api/v1/auth/google/callback').query(query);
    return cookie ? pending.set('Cookie', cookie) : pending;
  };

  const expectRefused = async (
    response: request.Response,
    sub: string,
    location = FAILURE,
  ) => {
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(location);
    expect(readCookie(response, 'session')).toBeUndefined();
    expect(await prisma.user.count({ where: { googleSub: sub } })).toBe(0);
  };

  beforeAll(async () => {
    provider = await startFakeOidcProvider();
    app = await createTestApp({
      override: (builder) =>
        builder
          .overrideProvider(OIDC_PROVIDER)
          .useValue({ issuer: provider.issuer, allowHttp: true }),
    });
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
    await provider.stop();
  });

  describe('starting', () => {
    it('sends the browser to the provider with state, nonce and PKCE', async () => {
      const { location, attempt } = await start();
      const { searchParams } = new URL(location);

      expect(Object.fromEntries(searchParams)).toMatchObject({
        client_id: testEnv.GOOGLE_CLIENT_ID,
        redirect_uri: testEnv.GOOGLE_REDIRECT_URI,
        response_type: 'code',
        scope: 'openid email profile',
        code_challenge_method: 'S256',
        code_challenge: expect.any(String),
        state: expect.any(String),
        nonce: expect.any(String),
      });
      expect(attempt.full).toMatch(/HttpOnly/);
      expect(attempt.full).toMatch(/SameSite=Lax/);
      expect(attempt.full).toMatch(/Max-Age=600;/);
    });
  });

  describe('coming back', () => {
    it('signs in, and /auth/me returns the user until logout', async () => {
      const claims = allowedUser();
      const { location, attempt } = await start();
      const response = await callback(
        provider.approve(location, claims),
        attempt.pair,
      ).expect(302);

      expect(response.headers.location).toBe(FRONTEND);
      expect(readCookie(response, 'sign_in_attempt')?.pair).toBe(
        'sign_in_attempt=',
      );
      const session = readCookie(response, 'session')!;
      expect(session.full).toMatch(/HttpOnly/);
      expect(session.full).toMatch(/SameSite=Lax/);

      const token = session.pair.replace('session=', '');
      const stored = await prisma.session.findMany({
        where: { user: { googleSub: claims.sub } },
      });
      expect(stored.map((row) => row.tokenHash)).toEqual([
        hashSessionToken(token),
      ]);

      const me = await http()
        .get('/api/v1/auth/me')
        .set('Cookie', session.pair)
        .expect(200);
      expect(me.body).toEqual({
        id: stored[0]?.userId,
        email: claims.email,
        displayName: claims.name,
        baseCurrency: 'EUR',
        language: 'en',
        theme: 'system',
      });

      await http()
        .post('/api/v1/auth/logout')
        .set('Cookie', session.pair)
        .set('Origin', FRONTEND)
        .expect(204);
      await http()
        .get('/api/v1/auth/me')
        .set('Cookie', session.pair)
        .expect(401);
    });

    it('recognises a returning user by sub, even with a new email', async () => {
      const claims = allowedUser();
      for (const email of ['allowed@example.com', 'Second@example.com']) {
        const { location, attempt } = await start();
        const response = await callback(
          provider.approve(location, { ...claims, email }),
          attempt.pair,
        );
        expect(response.headers.location).toBe(FRONTEND);
      }

      const users = await prisma.user.findMany({
        where: { googleSub: claims.sub },
      });
      expect(users.map((user) => user.email)).toEqual(['Second@example.com']);
    });

    it('gives default categories once, also to a user who has none yet', async () => {
      const claims = allowedUser();
      // A user from before categories existed.
      const { id: userId } = await prisma.user.create({
        data: {
          googleSub: claims.sub,
          email: claims.email,
          displayName: claims.name,
        },
      });
      const signIn = async () => {
        const { location, attempt } = await start();
        await callback(provider.approve(location, claims), attempt.pair);
      };

      await signIn();
      const first = await prisma.category.findMany({ where: { userId } });
      expect(first.filter(({ kind }) => kind === 'expense')).toHaveLength(10);
      expect(first.filter(({ kind }) => kind === 'income')).toHaveLength(4);

      await signIn();
      expect(await prisma.category.count({ where: { userId } })).toBe(14);
    });

    it('refuses an email that is not on the list', async () => {
      const claims = { ...allowedUser(), email: 'stranger@example.com' };
      const { location, attempt } = await start();
      await expectRefused(
        await callback(provider.approve(location, claims), attempt.pair),
        claims.sub,
        NOT_ALLOWED,
      );
    });

    it('refuses an unverified email', async () => {
      const claims = { ...allowedUser(), email_verified: false };
      const { location, attempt } = await start();
      await expectRefused(
        await callback(provider.approve(location, claims), attempt.pair),
        claims.sub,
        NOT_ALLOWED,
      );
    });

    it('refuses a wrong state', async () => {
      const claims = allowedUser();
      const { location, attempt } = await start();
      const query = provider.approve(location, claims);
      await expectRefused(
        await callback({ ...query, state: 'wrong' }, attempt.pair),
        claims.sub,
      );
    });

    it('refuses a callback in a browser that did not start the sign-in', async () => {
      const claims = allowedUser();
      const { location } = await start();
      await expectRefused(
        await callback(provider.approve(location, claims)),
        claims.sub,
      );
    });

    it('refuses an ID token with a wrong nonce or signature', async () => {
      for (const options of [{ nonce: 'wrong' }, { forged: true }]) {
        const claims = allowedUser();
        const { location, attempt } = await start();
        await expectRefused(
          await callback(
            provider.approve(location, claims, options),
            attempt.pair,
          ),
          claims.sub,
        );
      }
    });

    it('goes back to the frontend when the user cancels', async () => {
      const { location, attempt } = await start();
      const state = new URL(location).searchParams.get('state');
      const response = await callback(
        { error: 'access_denied', state },
        attempt.pair,
      );
      expect(response.headers.location).toBe(FAILURE);
    });
  });

  describe('sessions', () => {
    it('requires a session', async () => {
      const { body } = await http().get('/api/v1/auth/me').expect(401);
      expect(body).toEqual({
        code: 'unauthenticated',
        message: 'Sign in first',
      });
      await http()
        .get('/api/v1/auth/me')
        .set('Cookie', 'session=made-up')
        .expect(401);
    });

    it('refuses an expired session', async () => {
      const { cookie } = await createSignedInUser(app, {
        expiresAt: new Date(Date.now() - 1000),
      });
      await http().get('/api/v1/auth/me').set('Cookie', cookie).expect(401);
    });

    it('shows each user only themselves, and logout ends only their session', async () => {
      const a = await createSignedInUser(app);
      const b = await createSignedInUser(app);

      const me = await http().get('/api/v1/auth/me').set('Cookie', a.cookie);
      expect(me.body.id).toBe(a.user.id);

      await http()
        .post('/api/v1/auth/logout')
        .set('Cookie', a.cookie)
        .set('Origin', FRONTEND)
        .expect(204);
      await http().get('/api/v1/auth/me').set('Cookie', b.cookie).expect(200);
    });

    it('does not log out on a request from another site', async () => {
      const { cookie } = await createSignedInUser(app);
      await http()
        .post('/api/v1/auth/logout')
        .set('Cookie', cookie)
        .set('Origin', 'https://evil.example')
        .expect(403);
      await http().get('/api/v1/auth/me').set('Cookie', cookie).expect(200);
    });
  });
});
