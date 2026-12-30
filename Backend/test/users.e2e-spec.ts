import { createTestApp, type TestApp } from './helpers/app.js';
import { type Client, createClient } from './helpers/client.js';

describe('Users (e2e)', () => {
  let app: TestApp;
  let client: Client;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    client = await createClient(app);
  });

  afterAll(() => app.close());

  it('needs a session', async () => {
    await client
      .patch('/users/me', { theme: 'dark' })
      .set('Cookie', '')
      .expect(401);
  });

  it('changes language and theme, one at a time or together', async () => {
    const { body } = await client
      .patch('/users/me', { language: 'bg' })
      .expect(200);
    expect(body).toMatchObject({ language: 'bg', theme: 'system' });

    await client.patch('/users/me', { theme: 'dark' }).expect(200);
    const me = await client.get('/auth/me').expect(200);
    expect(me.body).toMatchObject({ language: 'bg', theme: 'dark' });

    await client
      .patch('/users/me', { language: 'en', theme: 'light' })
      .expect(200);
  });

  it("does not change another user's profile", async () => {
    const other = await createClient(app);
    await client
      .patch('/users/me', { language: 'bg', theme: 'dark' })
      .expect(200);

    const { body } = await other.get('/auth/me').expect(200);
    expect(body).toMatchObject({ language: 'en', theme: 'system' });
  });

  it.each([
    {},
    { language: 'de' },
    { theme: 'blue' },
    { theme: 'dark', email: 'new@example.com' },
  ])('refuses %j', async (changes) => {
    const { body } = await client.patch('/users/me', changes).expect(400);
    expect(body.code).toBe('validation_failed');
  });
});
