import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import { type Client, createAccount, createClient } from './helpers/client.js';

describe('Accounts (e2e)', () => {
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
    await request(app.getHttpServer()).get('/api/v1/accounts').expect(401);
  });

  it('creates an account that starts at zero', async () => {
    const { body } = await client
      .post('/accounts', { name: ' Wallet ', type: 'cash', currency: 'EUR' })
      .expect(201);
    expect(body).toEqual({
      id: expect.any(String),
      name: 'Wallet',
      type: 'cash',
      currency: 'EUR',
      balanceMinor: 0,
      archived: false,
    });
    await client.get(`/accounts/${body.id}`).expect(200, body);
  });

  it('stores an opening balance as an adjustment on the given day', async () => {
    const account = await createAccount(client, {
      openingBalance: { amountMinor: -5000, occurredOn: '2026-01-01' },
    });
    expect(account.balanceMinor).toBe(-5000);
    const { body } = await client.get(`/accounts/${account.id}`);
    expect(body.balanceMinor).toBe(-5000);

    const rows = await app
      .get(PrismaService)
      .transaction.findMany({ where: { accountId: account.id } });
    expect(rows).toMatchObject([{ kind: 'adjustment', amountMinor: -5000n }]);
    expect(rows[0]?.occurredOn.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });

  it.each([
    [{ currency: 'XXX' }, 'currency_not_supported'],
    [{ currency: 'eur' }, 'validation_failed'],
    [{ name: '  ' }, 'validation_failed'],
    [{ name: 'a\0b' }, 'validation_failed'],
    [{ type: 'crypto' }, 'validation_failed'],
    [{ userId: randomUUID() }, 'validation_failed'],
    [
      { openingBalance: { amountMinor: 1.5, occurredOn: '2026-01-01' } },
      'validation_failed',
    ],
    [
      { openingBalance: { amountMinor: 1, occurredOn: '2026-02-30' } },
      'validation_failed',
    ],
  ])('refuses %j', async (fields, code) => {
    const { body } = await client
      .post('/accounts', {
        name: 'Bank',
        type: 'bank',
        currency: 'EUR',
        ...fields,
      })
      .expect(400);
    expect(body.code).toBe(code);
  });

  it('renames an account, but keeps its currency fixed', async () => {
    const { id } = await createAccount(client);
    const { body } = await client
      .patch(`/accounts/${id}`, { name: 'Main', type: 'general' })
      .expect(200);
    expect(body).toMatchObject({ name: 'Main', type: 'general' });
    await client.patch(`/accounts/${id}`, { currency: 'USD' }).expect(400);
    await client.patch(`/accounts/${id}`, {}).expect(400);
  });

  it('archives and restores an account', async () => {
    const kept = await createAccount(client, { name: 'Kept' });
    const old = await createAccount(client, { name: 'Old' });
    const names = async (query = '') => {
      const { body } = await client.get(`/accounts${query}`).expect(200);
      return body.items.map(({ name }: { name: string }) => name);
    };

    const { body } = await client
      .patch(`/accounts/${old.id}`, { archived: true })
      .expect(200);
    expect(body.archived).toBe(true);
    expect(await names()).toEqual([kept.name]);
    expect(await names('?includeArchived=false')).toEqual([kept.name]);
    expect(await names('?includeArchived=true')).toEqual(['Kept', 'Old']);
    await client.get(`/accounts/${old.id}`).expect(200);

    await client.patch(`/accounts/${old.id}`, { archived: false }).expect(200);
    expect(await names()).toEqual(['Kept', 'Old']);
  });

  it("hides another user's accounts", async () => {
    const mine = await createAccount(client, {
      openingBalance: { amountMinor: 100, occurredOn: '2026-01-01' },
    });
    const stranger = await createClient(app);

    const { body } = await stranger.get('/accounts?includeArchived=true');
    expect(body).toEqual({ items: [] });
    for (const id of [mine.id, randomUUID()]) {
      const read = await stranger.get(`/accounts/${id}`).expect(404);
      expect(read.body.code).toBe('account_not_found');
      await stranger.patch(`/accounts/${id}`, { name: 'Mine' }).expect(404);
    }
    await client.get(`/accounts/${mine.id}`).expect(200, mine);
  });
});
