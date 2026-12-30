import request from 'supertest';
import { testEnv } from '../test-env.js';
import type { TestApp } from './app.js';
import { createSignedInUser } from './session.js';

/** Sends requests under /api/v1 as a new signed-in user. */
export async function createClient(app: TestApp) {
  const { user, cookie } = await createSignedInUser(app);
  const send =
    (method: 'get' | 'post' | 'patch' | 'delete') =>
    (path: string, body?: object) =>
      request(app.getHttpServer())
        [method](`/api/v1${path}`)
        .set('Cookie', cookie)
        .set('Origin', testEnv.FRONTEND_URL)
        .send(body);

  return {
    user,
    get: send('get'),
    post: send('post'),
    patch: send('patch'),
    delete: send('delete'),
  };
}

export type Client = Awaited<ReturnType<typeof createClient>>;

/** Creates an account and returns it as the API does. */
export async function createAccount(client: Client, fields: object = {}) {
  const { body } = await client
    .post('/accounts', {
      name: 'Bank',
      type: 'bank',
      currency: 'EUR',
      ...fields,
    })
    .expect(201);
  return body;
}

/** Moves 500 between two accounts and returns the transfer as the API does. */
export async function createTransfer(
  client: Client,
  fields: { fromAccountId: string; toAccountId: string } & object,
) {
  const { body } = await client
    .post('/transfers', {
      amountMinor: 500,
      occurredOn: '2026-03-15',
      ...fields,
    })
    .expect(201);
  return body;
}

/** Creates a category and returns it as the API does. */
export async function createCategory(client: Client, fields: object = {}) {
  const { body } = await client
    .post('/categories', { name: 'Groceries', kind: 'expense', ...fields })
    .expect(201);
  return body;
}
