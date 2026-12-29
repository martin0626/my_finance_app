import { envSchema } from './env.schema.js';

const valid = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5433/finance',
  FRONTEND_URL: 'http://localhost:5173',
  GOOGLE_CLIENT_ID: 'client-id',
  GOOGLE_CLIENT_SECRET: 'client-secret',
  GOOGLE_REDIRECT_URI: 'http://localhost:3000/api/v1/auth/google/callback',
  ALLOWED_EMAILS: 'one@example.com',
};

const failingKeys = (input: Record<string, string | undefined>) =>
  envSchema.safeParse(input).error?.issues.map((issue) => issue.path[0]) ?? [];

describe('envSchema', () => {
  it('fills in defaults and coerces the port', () => {
    expect(envSchema.parse(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
    });
    expect(envSchema.parse({ ...valid, PORT: '4000' }).PORT).toBe(4000);
  });

  it.each(Object.keys(valid))('rejects a missing or empty %s', (key) => {
    expect(failingKeys({ ...valid, [key]: undefined })).toContain(key);
    expect(failingKeys({ ...valid, [key]: '' })).toContain(key);
  });

  it('splits, trims and lowercases the allowed emails', () => {
    const env = envSchema.parse({
      ...valid,
      ALLOWED_EMAILS: ' One@Example.com , two@example.com,',
    });
    expect(env.ALLOWED_EMAILS).toEqual(['one@example.com', 'two@example.com']);
  });

  it('rejects an allowed email that is not an email', () => {
    expect(
      failingKeys({ ...valid, ALLOWED_EMAILS: 'one@example.com,nope' }),
    ).toEqual(['ALLOWED_EMAILS']);
  });

  it('normalises FRONTEND_URL to an origin and rejects a path', () => {
    expect(
      envSchema.parse({ ...valid, FRONTEND_URL: 'http://localhost:5173/' })
        .FRONTEND_URL,
    ).toBe('http://localhost:5173');
    expect(
      failingKeys({ ...valid, FRONTEND_URL: 'http://localhost:5173/app' }),
    ).toEqual(['FRONTEND_URL']);
  });

  it('rejects a database that is not Postgres', () => {
    expect(
      failingKeys({ ...valid, DATABASE_URL: 'mysql://localhost/x' }),
    ).toEqual(['DATABASE_URL']);
  });

  it('requires https in production', () => {
    expect(failingKeys({ ...valid, NODE_ENV: 'production' })).toEqual([
      'FRONTEND_URL',
      'GOOGLE_REDIRECT_URI',
    ]);
  });
});
