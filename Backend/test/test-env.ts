/** Environment for e2e tests, except DATABASE_URL. No value is a real credential. */
export const testEnv = {
  NODE_ENV: 'test',
  FRONTEND_URL: 'http://localhost:5173',
  GOOGLE_CLIENT_ID: 'test-client-id',
  GOOGLE_CLIENT_SECRET: 'test-client-secret',
  GOOGLE_REDIRECT_URI: 'http://localhost:3000/api/v1/auth/google/callback',
  ALLOWED_EMAILS: 'allowed@example.com,second@example.com',
};
