import request from 'supertest';
import type { CreateTransaction } from '../../src/modules/transactions/transactions.schemas.js';
import type { CreateTransfer } from '../../src/modules/transactions/transfers.schemas.js';
import { testEnv } from '../test-env.js';
import type { TestApp } from './app.js';
import { createSignedInUser } from './session.js';

/** Sends requests under /api/v1 as a new signed-in user. */
export async function createClient(app: TestApp) {
  const { user, cookie } = await createSignedInUser(app);
  const send =
    (method: 'get' | 'post' | 'put' | 'patch' | 'delete') =>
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
    put: send('put'),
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
  fields: Partial<CreateTransfer> &
    Pick<CreateTransfer, 'fromAccountId' | 'toAccountId'>,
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

/** Records an expense of 1000 and returns the transaction as the API does. */
export async function createTransaction(
  client: Client,
  fields: Partial<CreateTransaction> &
    Pick<CreateTransaction, 'accountId' | 'categoryId'>,
) {
  const { body } = await client
    .post('/transactions', {
      kind: 'expense',
      amountMinor: -1000,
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
