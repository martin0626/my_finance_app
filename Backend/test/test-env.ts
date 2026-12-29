/** Environment for e2e tests. None of these values are real credentials. */
export const testEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://unused:unused@localhost:1/unused',
  FRONTEND_URL: 'http://localhost:5173',
  GOOGLE_CLIENT_ID: 'test-client-id',
  GOOGLE_CLIENT_SECRET: 'test-client-secret',
  GOOGLE_REDIRECT_URI: 'http://localhost:3000/api/v1/auth/google/callback',
  ALLOWED_EMAILS: 'allowed@example.com,second@example.com',
};
