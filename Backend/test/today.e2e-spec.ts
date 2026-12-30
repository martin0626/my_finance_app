import { todayIn } from '../src/common/today.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import {
  type Client,
  createAccount,
  createCategory,
  createClient,
  createTransaction,
  createTransfer,
} from './helpers/client.js';

// 26 hours apart, so it is always a later day in the first than in the second.
const EAST = 'Pacific/Kiritimati';
const WEST = 'Etc/GMT+12';

describe('Dates and X-Timezone (e2e)', () => {
  let app: TestApp;
  let client: Client;
  let accountId: string;
  let savingsId: string;
  let categoryId: string;

  beforeAll(async () => {
    app = await createTestApp();
    client = await createClient(app);
    accountId = (await createAccount(client)).id;
    savingsId = (await createAccount(client, { type: 'savings' })).id;
    categoryId = (await createCategory(client)).id;
  });

  afterAll(() => app.close());

  const newRecords = (occurredOn: string): [string, object][] => [
    [
      '/transactions',
      { accountId, categoryId, kind: 'expense', amountMinor: -100, occurredOn },
    ],
    [
      '/transfers',
      {
        fromAccountId: accountId,
        toAccountId: savingsId,
        amountMinor: 100,
        occurredOn,
      },
    ],
    [
      '/accounts',
      {
        name: 'Cash',
        type: 'cash',
        currency: 'EUR',
        openingBalance: { amountMinor: 100, occurredOn },
      },
    ],
  ];

  it("allows the user's today, and refuses the same day where it is still tomorrow", async () => {
    for (const [path, body] of newRecords(todayIn(EAST))) {
      await client.post(path, body).set('X-Timezone', EAST).expect(201);
      const refused = await client
        .post(path, body)
        .set('X-Timezone', WEST)
        .expect(400);
      expect(refused.body.code).toBe('date_in_future');
    }
  });

  it('uses UTC without the header', async () => {
    for (const [path, body] of newRecords('2999-01-01')) {
      const refused = await client.post(path, body).expect(400);
      expect(refused.body.code).toBe('date_in_future');
    }
  });

  it('refuses moving a record to the future', async () => {
    const transaction = await createTransaction(client, {
      accountId,
      categoryId,
    });
    const transfer = await createTransfer(client, {
      fromAccountId: accountId,
      toAccountId: savingsId,
    });
    for (const path of [
      `/transactions/${transaction.id}`,
      `/transfers/${transfer.id}`,
    ]) {
      const refused = await client
        .patch(path, { occurredOn: '2999-01-01' })
        .expect(400);
      expect(refused.body.code).toBe('date_in_future');
    }
  });

  it('keeps an old record with a future date editable', async () => {
    const { id } = await createTransaction(client, { accountId, categoryId });
    await app.get(PrismaService).transaction.update({
      where: { id },
      data: { occurredOn: new Date('2999-01-01') },
    });
    await client
      .patch(`/transactions/${id}`, { note: 'Rent', occurredOn: '2999-01-01' })
      .expect(200);
  });

  it('refuses an unknown time zone', async () => {
    const [path, body] = newRecords('2026-03-15')[0]!;
    const refused = await client
      .post(path, body)
      .set('X-Timezone', 'Mars/Olympus')
      .expect(400);
    expect(refused.body.code).toBe('invalid_timezone');
  });
});
