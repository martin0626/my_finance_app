import request from 'supertest';
import { createTestApp, type TestApp } from './helpers/app.js';
import {
  type Client,
  createAccount,
  createClient,
  createTransfer,
} from './helpers/client.js';

describe('Transfers (e2e)', () => {
  let app: TestApp;
  let client: Client;
  let bank: { id: string };
  let savings: { id: string };
  let dollars: { id: string };

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    client = await createClient(app);
    bank = await createAccount(client);
    savings = await createAccount(client, { type: 'savings' });
    dollars = await createAccount(client, { currency: 'USD' });
  });

  afterAll(() => app.close());

  const create = (fields: object = {}) =>
    createTransfer(client, {
      fromAccountId: bank.id,
      toAccountId: savings.id,
      ...fields,
    });

  const post = (fields: object = {}) =>
    client.post('/transfers', {
      fromAccountId: bank.id,
      toAccountId: savings.id,
      amountMinor: 500,
      occurredOn: '2026-03-15',
      ...fields,
    });

  const balances = async () => {
    const { body } = await client.get('/accounts').expect(200);
    const byId = new Map<string, number>(
      body.items.map((account: { id: string; balanceMinor: number }) => [
        account.id,
        account.balanceMinor,
      ]),
    );
    return [bank, savings, dollars].map(({ id }) => byId.get(id));
  };

  const list = async (query: object = {}) =>
    (await client.get('/transactions').query(query).expect(200)).body.items;

  const expectError = async (
    pending: request.Test,
    status: number,
    code: string,
  ) => {
    const { body } = await pending.expect(status);
    expect(body.code).toBe(code);
  };

  it('needs a session', async () => {
    const { id } = await create();
    await request(app.getHttpServer())
      .get(`/api/v1/transfers/${id}`)
      .expect(401);
  });

  it('moves money to savings without income or spending', async () => {
    const transfer = await create({ note: 'March' });
    expect(transfer).toEqual({
      id: expect.any(String),
      fromAccountId: bank.id,
      toAccountId: savings.id,
      amountMinor: 500,
      currency: 'EUR',
      receivedAmountMinor: 500,
      receivedCurrency: 'EUR',
      occurredOn: '2026-03-15',
      note: 'March',
    });
    await client.get(`/transfers/${transfer.id}`).expect(200, transfer);
    expect(await balances()).toEqual([-500, 500, 0]);

    const sides = await list({ kind: 'transfer' });
    expect(sides).toHaveLength(2);
    for (const side of sides) {
      expect(side).toMatchObject({
        transferId: transfer.id,
        categoryId: null,
        note: 'March',
      });
    }
    expect(await list({ kind: 'expense' })).toEqual([]);
    expect(await list({ kind: 'income' })).toEqual([]);
  });

  it('moves money across currencies with both amounts', async () => {
    const transfer = await create({
      toAccountId: dollars.id,
      receivedAmountMinor: 533,
    });
    expect(transfer).toMatchObject({
      amountMinor: 500,
      currency: 'EUR',
      receivedAmountMinor: 533,
      receivedCurrency: 'USD',
    });
    expect(await balances()).toEqual([-500, 0, 533]);

    const path = `/transfers/${transfer.id}`;
    await client.patch(path, { amountMinor: 510 }).expect(200);
    expect(await balances()).toEqual([-510, 0, 533]);
    await client.patch(path, { receivedAmountMinor: 540 }).expect(200);
    expect(await balances()).toEqual([-510, 0, 540]);
  });

  it('refuses what breaks the money rules', async () => {
    const cases: [object, string][] = [
      [{ amountMinor: 0 }, 'validation_failed'],
      [{ amountMinor: -500 }, 'validation_failed'],
      [{ amountMinor: 1.5 }, 'validation_failed'],
      [{ categoryId: bank.id }, 'validation_failed'],
      [{ toAccountId: bank.id }, 'transfer_same_account'],
      [{ receivedAmountMinor: 500 }, 'received_amount_not_allowed'],
      [{ toAccountId: dollars.id }, 'received_amount_required'],
    ];
    for (const [fields, code] of cases) {
      await expectError(post(fields), 400, code);
    }
    expect(await list()).toEqual([]);
  });

  it('updates both sides together', async () => {
    const cash = await createAccount(client, { type: 'cash' });
    const { id } = await create({ note: 'Typo' });
    const patch = (changes: object) =>
      client.patch(`/transfers/${id}`, changes);

    const { body } = await patch({
      fromAccountId: cash.id,
      amountMinor: 700,
      occurredOn: '2026-03-16',
      note: null,
    }).expect(200);
    expect(body).toMatchObject({
      fromAccountId: cash.id,
      toAccountId: savings.id,
      amountMinor: 700,
      receivedAmountMinor: 700,
      occurredOn: '2026-03-16',
      note: null,
    });
    await client.get(`/transfers/${id}`).expect(200, body);
    expect(await balances()).toEqual([0, 700, 0]);
    for (const side of await list({ kind: 'transfer' })) {
      expect(side).toMatchObject({ occurredOn: '2026-03-16', note: null });
    }

    // The accounts can also trade places.
    await patch({ fromAccountId: savings.id, toAccountId: cash.id }).expect(
      200,
    );
    expect(await balances()).toEqual([0, -700, 0]);

    for (const [changes, code] of [
      [{}, 'validation_failed'],
      [{ receivedAmountMinor: 1 }, 'received_amount_not_allowed'],
      [{ toAccountId: savings.id }, 'transfer_same_account'],
      [{ toAccountId: dollars.id }, 'account_currency_mismatch'],
      [{ fromAccountId: dollars.id }, 'account_currency_mismatch'],
    ] as const) {
      await expectError(patch(changes), 400, code);
    }
    expect(await balances()).toEqual([0, -700, 0]);
  });

  it('keeps the two sides equal under changes at the same time', async () => {
    const { id } = await create();
    await Promise.all(
      [1, 2, 3, 4, 5].map((amountMinor) =>
        client.patch(`/transfers/${id}`, { amountMinor }).expect(200),
      ),
    );
    const [from, to] = await balances();
    expect(from! + to!).toBe(0);
  });

  it('deletes both sides together', async () => {
    const { id } = await create();
    await client.delete(`/transfers/${id}`).expect(204);
    expect(await list()).toEqual([]);
    expect(await balances()).toEqual([0, 0, 0]);
    await client.get(`/transfers/${id}`).expect(404);
    await client.delete(`/transfers/${id}`).expect(404);
  });

  it("can't change one side as a transaction", async () => {
    const { id } = await create();
    for (const side of await list()) {
      const path = `/transactions/${side.id}`;
      const code = 'transaction_in_transfer';
      const { body } = await client.patch(path, { amountMinor: 1 }).expect(409);
      expect(body).toMatchObject({ code, details: { transferId: id } });
      await expectError(client.delete(path), 409, code);
    }
    expect(await balances()).toEqual([-500, 500, 0]);
  });

  it('takes no new transfer on an archived account, but old ones stay editable', async () => {
    const cash = await createAccount(client, { type: 'cash' });
    const { id } = await create();
    const elsewhere = await create({ toAccountId: cash.id });
    await client
      .patch(`/accounts/${savings.id}`, { archived: true })
      .expect(200);

    const code = 'account_archived';
    await expectError(post(), 409, code);
    await expectError(
      post({ fromAccountId: savings.id, toAccountId: bank.id }),
      409,
      code,
    );
    await expectError(
      client.patch(`/transfers/${elsewhere.id}`, { toAccountId: savings.id }),
      409,
      code,
    );
    await client.patch(`/transfers/${id}`, { amountMinor: 1 }).expect(200);
    await client.delete(`/transfers/${id}`).expect(204);
  });

  it("keeps another user's data out of reach", async () => {
    const mine = await create();
    const stranger = await createClient(app);
    const theirBank = await createAccount(stranger);
    const theirSavings = await createAccount(stranger);
    const theirs = await createTransfer(stranger, {
      fromAccountId: theirBank.id,
      toAccountId: theirSavings.id,
    });

    const path = `/transfers/${mine.id}`;
    const notFound = 'transfer_not_found';
    await expectError(stranger.get(path), 404, notFound);
    await expectError(stranger.patch(path, { amountMinor: 1 }), 404, notFound);
    await expectError(stranger.delete(path), 404, notFound);

    const { body } = await stranger.get('/transactions').expect(200);
    expect(body.items).toHaveLength(2);
    expect(JSON.stringify(body)).not.toContain(mine.id);

    // Neither side may point at my account.
    for (const ids of [{ fromAccountId: bank.id }, { toAccountId: bank.id }]) {
      await expectError(
        stranger.post('/transfers', {
          fromAccountId: theirBank.id,
          toAccountId: theirSavings.id,
          amountMinor: 1,
          occurredOn: '2026-03-15',
          ...ids,
        }),
        404,
        'account_not_found',
      );
      await expectError(
        stranger.patch(`/transfers/${theirs.id}`, ids),
        404,
        'account_not_found',
      );
    }
    await client.get(path).expect(200, mine);
    expect(await balances()).toEqual([-500, 500, 0]);
  });
});
