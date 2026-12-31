import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createTestApp, type TestApp } from './helpers/app.js';
import {
  type Client,
  createAccount,
  createCategory,
  createClient,
} from './helpers/client.js';

describe('Transactions (e2e)', () => {
  let app: TestApp;
  let client: Client;
  let bank: { id: string };
  let groceries: { id: string };
  let salary: { id: string };

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    client = await createClient(app);
    bank = await createAccount(client);
    groceries = await createCategory(client);
    salary = await createCategory(client, { name: 'Salary', kind: 'income' });
  });

  afterAll(() => app.close());

  const post = (fields: object = {}) =>
    client.post('/transactions', {
      accountId: bank.id,
      categoryId: groceries.id,
      kind: 'expense',
      amountMinor: -1250,
      occurredOn: '2026-03-15',
      ...fields,
    });

  const create = async (fields: object = {}) =>
    (await post(fields).expect(201)).body;

  const balanceOf = async (id: string) =>
    (await client.get(`/accounts/${id}`).expect(200)).body.balanceMinor;

  const list = async (query: object = {}) =>
    (await client.get('/transactions').query(query).expect(200)).body;

  const notes = async (query: object = {}) =>
    (await list(query)).items.map(({ note }: { note: string }) => note);

  const expectError = async (
    pending: request.Test,
    status: number,
    code: string,
  ) => {
    const { body } = await pending.expect(status);
    expect(body.code).toBe(code);
  };

  it('needs a session', async () => {
    await request(app.getHttpServer()).get('/api/v1/transactions').expect(401);
  });

  it('records a day of income, expenses and a refund', async () => {
    const cash = await createAccount(client, {
      name: 'Cash',
      openingBalance: { amountMinor: 10_000, occurredOn: '2026-01-01' },
    });
    const expense = await create({ note: 'Market' });
    expect(expense).toEqual({
      id: expect.any(String),
      accountId: bank.id,
      categoryId: groceries.id,
      transferId: null,
      kind: 'expense',
      amountMinor: -1250,
      currency: 'EUR',
      occurredOn: '2026-03-15',
      note: 'Market',
      original: null,
    });
    await client.get(`/transactions/${expense.id}`).expect(200, expense);
    await create({
      kind: 'income',
      categoryId: salary.id,
      amountMinor: 200_000,
    });
    await create({ amountMinor: 250, note: 'Refund' });
    await create({ accountId: cash.id, amountMinor: -300 });

    expect(await balanceOf(bank.id)).toBe(199_000);
    expect(await balanceOf(cash.id)).toBe(9_700);
  });

  it('keeps the original amount of a purchase abroad', async () => {
    const original = { amountMinor: -1400, currency: 'USD' };
    const { id } = await create({ original });
    const { body } = await client.get(`/transactions/${id}`);
    expect(body).toMatchObject({ amountMinor: -1250, original });

    const cleared = await client
      .patch(`/transactions/${id}`, { original: null })
      .expect(200);
    expect(cleared.body.original).toBeNull();
  });

  it('refuses what breaks the money rules', async () => {
    const usd = (amountMinor: number) => ({ amountMinor, currency: 'USD' });
    const cases: [object, string][] = [
      [{ amountMinor: 0 }, 'validation_failed'],
      [{ amountMinor: -12.5 }, 'validation_failed'],
      [{ kind: 'transfer' }, 'validation_failed'],
      [{ kind: 'adjustment' }, 'validation_failed'],
      [{ categoryId: null }, 'validation_failed'],
      [{ currency: 'USD' }, 'validation_failed'],
      [{ categoryId: salary.id }, 'category_kind_mismatch'],
      [{ kind: 'income' }, 'category_kind_mismatch'],
      [
        { kind: 'income', categoryId: salary.id, amountMinor: -1 },
        'income_must_be_positive',
      ],
      [{ original: usd(1400) }, 'original_sign_mismatch'],
      [
        { original: { amountMinor: -1, currency: 'EUR' } },
        'original_currency_same',
      ],
      [
        { original: { amountMinor: -1, currency: 'XXX' } },
        'currency_not_supported',
      ],
    ];
    for (const [fields, code] of cases) {
      await expectError(post(fields), 400, code);
    }
    expect((await list()).items).toEqual([]);
  });

  it('updates a transaction, and the balances follow', async () => {
    const other = await createAccount(client, { name: 'Other' });
    const dollars = await createAccount(client, { currency: 'USD' });
    const { id } = await create({ note: 'Typo' });
    const patch = (changes: object) =>
      client.patch(`/transactions/${id}`, changes);

    const { body } = await patch({
      accountId: other.id,
      amountMinor: -2000,
      occurredOn: '2026-03-16',
      note: null,
    }).expect(200);
    expect(body).toMatchObject({
      accountId: other.id,
      categoryId: groceries.id,
      amountMinor: -2000,
      occurredOn: '2026-03-16',
      note: null,
    });
    expect(await balanceOf(bank.id)).toBe(0);
    expect(await balanceOf(other.id)).toBe(-2000);

    await expectError(
      patch({ accountId: dollars.id }),
      400,
      'account_currency_mismatch',
    );
    await expectError(
      patch({ categoryId: salary.id }),
      400,
      'category_kind_mismatch',
    );
    await expectError(patch({ kind: 'income' }), 400, 'validation_failed');
    await expectError(patch({}), 400, 'validation_failed');
  });

  it('checks a changed amount against the stored original amount', async () => {
    const { id } = await create({
      original: { amountMinor: -1400, currency: 'USD' },
    });
    await expectError(
      client.patch(`/transactions/${id}`, { amountMinor: 1250 }),
      400,
      'original_sign_mismatch',
    );
  });

  it('deletes a transaction', async () => {
    const { id } = await create();
    await client.delete(`/transactions/${id}`).expect(204);
    await client.get(`/transactions/${id}`).expect(404);
    await client.delete(`/transactions/${id}`).expect(404);
    expect(await balanceOf(bank.id)).toBe(0);
  });

  it('corrects and removes an opening balance', async () => {
    const account = await createAccount(client, {
      openingBalance: { amountMinor: 500, occurredOn: '2026-01-01' },
    });
    const { items } = await list({ accountId: account.id });
    expect(items).toMatchObject([{ kind: 'adjustment', categoryId: null }]);
    const path = `/transactions/${items[0].id}`;

    await client.patch(path, { amountMinor: -700 }).expect(200);
    expect(await balanceOf(account.id)).toBe(-700);
    for (const changes of [
      { categoryId: groceries.id },
      { accountId: bank.id },
      { original: { amountMinor: -1, currency: 'USD' } },
    ]) {
      await expectError(
        client.patch(path, changes),
        400,
        'adjustment_field_not_allowed',
      );
    }
    await client.delete(path).expect(204);
    expect(await balanceOf(account.id)).toBe(0);
  });

  it('takes nothing new on what is archived, but old records stay editable', async () => {
    const { id } = await create();
    const other = await createAccount(client);
    const elsewhere = await create({ accountId: other.id });
    await client.patch(`/accounts/${bank.id}`, { archived: true }).expect(200);
    await expectError(post(), 409, 'account_archived');
    await expectError(
      client.patch(`/transactions/${elsewhere.id}`, { accountId: bank.id }),
      409,
      'account_archived',
    );

    await client
      .patch(`/categories/${groceries.id}`, { archived: true })
      .expect(200);
    await expectError(post({ accountId: other.id }), 409, 'category_archived');
    await client
      .patch(`/transactions/${id}`, {
        accountId: bank.id,
        categoryId: groceries.id,
        amountMinor: -1,
      })
      .expect(200);
  });

  describe('list', () => {
    it('pages newest first, without gaps or repeats', async () => {
      // Several on one day, so the id has to break the tie.
      for (const [note, occurredOn] of [
        ['a', '2026-03-01'],
        ['b', '2026-03-02'],
        ['c', '2026-03-02'],
        ['d', '2026-03-02'],
        ['e', '2026-02-28'],
      ]) {
        await create({ note, occurredOn });
      }
      const seen: string[] = [];
      let cursor: string | undefined;
      let pages = 0;
      do {
        const page = await list({ limit: 2, ...(cursor && { cursor }) });
        seen.push(...page.items.map(({ note }: { note: string }) => note));
        cursor = page.nextCursor ?? undefined;
        pages += 1;
      } while (cursor && pages < 10);

      expect(seen).toEqual(['d', 'c', 'b', 'a', 'e']);
      expect(pages).toBe(3);
      expect((await list({ limit: 5 })).nextCursor).toBeNull();
    });

    it('filters', async () => {
      const cash = await createAccount(client, { name: 'Cash' });
      const fruit = await createCategory(client, {
        name: 'Fruit',
        parentId: groceries.id,
      });
      const travel = await createCategory(client, { name: 'Travel' });
      await create({ note: 'Weekly SHOP', occurredOn: '2026-03-01' });
      await create({
        note: '50% off_apples',
        occurredOn: '2026-03-10',
        categoryId: fruit.id,
        accountId: cash.id,
      });
      await create({
        note: 'Train',
        occurredOn: '2026-03-31',
        categoryId: travel.id,
      });
      await create({
        note: 'Pay',
        occurredOn: '2026-04-01',
        kind: 'income',
        categoryId: salary.id,
        amountMinor: 1,
      });

      expect(await notes({ from: '2026-03-10', to: '2026-03-31' })).toEqual([
        'Train',
        '50% off_apples',
      ]);
      expect(await notes({ accountId: cash.id })).toEqual(['50% off_apples']);
      expect(await notes({ categoryId: groceries.id })).toEqual([
        '50% off_apples',
        'Weekly SHOP',
      ]);
      expect(await notes({ kind: 'income' })).toEqual(['Pay']);
      expect(await notes({ search: 'shop' })).toEqual(['Weekly SHOP']);
      const inCategories = (...searchCategoryId: string[]) =>
        notes({ search: 'shop', searchCategoryId });
      expect(await inCategories(travel.id)).toEqual(['Train', 'Weekly SHOP']);
      expect(await inCategories(travel.id, fruit.id)).toEqual([
        'Train',
        '50% off_apples',
        'Weekly SHOP',
      ]);
      // Wildcards are plain text.
      expect(await notes({ search: '%' })).toEqual(['50% off_apples']);
      expect(await notes({ search: 'f_a' })).toEqual(['50% off_apples']);
      expect(await notes({ search: 'e_k' })).toEqual([]);
      expect(await notes({ search: '\\' })).toEqual([]);
    });

    it.each([
      { limit: 0 },
      { limit: 101 },
      { cursor: 'nonsense' },
      { from: '2026-02-30' },
      { accountId: '1' },
      { search: 'x', searchCategoryId: '1' },
      { unknown: 'x' },
    ])('refuses %j', async (query) => {
      await expectError(
        client.get('/transactions').query(query),
        400,
        'validation_failed',
      );
    });
  });

  it('suggests the expenses that repeat most', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const daysAgo = (days: number) => {
      const date = new Date(`${today}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() - days);
      return date.toISOString().slice(0, 10);
    };
    const old = await createCategory(client, { name: 'Old' });
    const repeat = async (times: number, fields: object) => {
      for (let i = 0; i < times; i++) {
        await create({ occurredOn: daysAgo(i), ...fields });
      }
    };
    await repeat(2, { note: 'Lunch', amountMinor: -980 });
    await repeat(3, { note: 'Coffee', amountMinor: -260 });
    await repeat(2, { occurredOn: daysAgo(60), amountMinor: -4500 });
    // None of these is a habit to suggest.
    await repeat(1, { note: 'Once' });
    await repeat(4, { note: 'Long ago', occurredOn: daysAgo(61) });
    await repeat(4, { note: 'Refund', amountMinor: 100 });
    await repeat(4, { note: 'Archived', categoryId: old.id });
    await repeat(4, {
      note: 'Abroad',
      original: { amountMinor: -1400, currency: 'USD' },
    });
    await repeat(4, {
      kind: 'income',
      categoryId: salary.id,
      amountMinor: 200,
    });
    await client.patch(`/categories/${old.id}`, { archived: true }).expect(200);

    const frequent = async (query: object = {}, from = client) =>
      (await from.get('/transactions/frequent').query(query).expect(200)).body
        .items;
    const base = {
      accountId: bank.id,
      categoryId: groceries.id,
      currency: 'EUR',
    };
    expect(await frequent()).toEqual([
      { ...base, note: 'Coffee', amountMinor: -260 },
      { ...base, note: 'Lunch', amountMinor: -980 },
      { ...base, note: null, amountMinor: -4500 },
    ]);
    expect(await frequent({ limit: 1 })).toHaveLength(1);
    expect(await frequent({}, await createClient(app))).toEqual([]);

    await client.patch(`/accounts/${bank.id}`, { archived: true }).expect(200);
    expect(await frequent()).toEqual([]);
  });

  it("keeps another user's data out of reach", async () => {
    const mine = await create({ note: 'Private' });
    const stranger = await createClient(app);
    const account = await createAccount(stranger);
    const category = await createCategory(stranger);
    const theirs = {
      accountId: account.id,
      categoryId: category.id,
      kind: 'expense',
      amountMinor: -1,
      occurredOn: '2026-03-15',
    };
    const own = (await stranger.post('/transactions', theirs).expect(201)).body;

    for (const query of [
      {},
      { accountId: bank.id },
      { categoryId: groceries.id },
      { search: 'Private' },
    ]) {
      const { body } = await stranger.get('/transactions').query(query);
      expect(JSON.stringify(body)).not.toContain(mine.id);
    }

    const path = `/transactions/${mine.id}`;
    const notFound = 'transaction_not_found';
    await expectError(stranger.get(path), 404, notFound);
    await expectError(stranger.patch(path, { note: 'x' }), 404, notFound);
    await expectError(stranger.delete(path), 404, notFound);

    // Nor may their own transactions point at my account or category.
    for (const [ids, code] of [
      [{ accountId: bank.id }, 'account_not_found'],
      [{ categoryId: groceries.id }, 'category_not_found'],
      [{ accountId: randomUUID() }, 'account_not_found'],
    ] as const) {
      await expectError(
        stranger.post('/transactions', { ...theirs, ...ids }),
        404,
        code,
      );
      await expectError(
        stranger.patch(`/transactions/${own.id}`, ids),
        404,
        code,
      );
    }
    await client.get(path).expect(200, mine);
    expect(await balanceOf(bank.id)).toBe(-1250);
  });
});
