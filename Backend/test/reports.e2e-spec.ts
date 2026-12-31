import request from 'supertest';
import type { CreateTransaction } from '../src/modules/transactions/transactions.schemas.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import {
  type Client,
  createAccount,
  createCategory,
  createClient,
  createTransaction,
  createTransfer,
} from './helpers/client.js';

describe('Reports (e2e)', () => {
  let app: TestApp;
  let client: Client;
  let bank: { id: string };
  let savings: { id: string };
  let dollars: { id: string };
  let groceries: { id: string };
  let salary: { id: string };

  beforeAll(async () => {
    app = await createTestApp();
  });

  /** One user with income, spending, refunds, transfers and two currencies. */
  beforeEach(async () => {
    client = await createClient(app);
    bank = await createAccount(client, {
      openingBalance: { amountMinor: 100_000, occurredOn: '2026-01-31' },
    });
    savings = await createAccount(client, { type: 'savings' });
    dollars = await createAccount(client, { currency: 'USD' });
    groceries = await createCategory(client);
    salary = await createCategory(client, { name: 'Salary', kind: 'income' });

    await spend({ amountMinor: -3000, occurredOn: '2026-02-01' });
    await spend({ amountMinor: 500, occurredOn: '2026-02-28' });
    // 15.00 USD is 14.0686... EUR.
    await spend({ accountId: dollars.id, amountMinor: -1500 });
    await spend({ amountMinor: -200, occurredOn: '2026-04-01' });
    await spend({
      kind: 'income',
      categoryId: salary.id,
      amountMinor: 200_000,
      occurredOn: '2026-02-28',
    });
    await createTransfer(client, {
      fromAccountId: bank.id,
      toAccountId: savings.id,
      amountMinor: 50_000,
      occurredOn: '2026-02-28',
    });
    await createTransfer(client, {
      fromAccountId: savings.id,
      toAccountId: bank.id,
      amountMinor: 10_000,
      occurredOn: '2026-03-01',
    });
  });

  afterAll(() => app.close());

  it('adds up the spending of each day in a month', async () => {
    const totals = async (from: Client, month: string) =>
      (
        await from
          .get('/transactions/daily-totals')
          .query({ month })
          .expect(200)
      ).body;

    // The refund counts, transfers and income don't.
    expect(await totals(client, '2026-02')).toEqual({
      currency: 'EUR',
      month: '2026-02',
      totalMinor: 2500,
      items: [
        { day: '2026-02-01', spentMinor: 3000 },
        { day: '2026-02-28', spentMinor: -500 },
      ],
    });
    // Converted from dollars.
    expect(await totals(client, '2026-03')).toMatchObject({ totalMinor: 1407 });
    expect(await totals(await createClient(app), '2026-02')).toMatchObject({
      totalMinor: 0,
      items: [],
    });
    await client.get('/transactions/daily-totals?month=2026-13').expect(400);
    await client.get('/transactions/daily-totals').expect(400);
  });

  const spend = (fields: Partial<CreateTransaction>) =>
    createTransaction(client, {
      accountId: bank.id,
      categoryId: groceries.id,
      ...fields,
    });

  const report = async (path: string, query: object, as = client) =>
    (await as.get(`/reports/${path}`).query(query).expect(200)).body;

  it('needs a session', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/reports/monthly?from=2026-01&to=2026-01')
      .expect(401);
  });

  describe('monthly', () => {
    const range = { from: '2026-01', to: '2026-04' };
    const month = (
      name: string,
      [incomeMinor, spendingMinor, savingsMinor]: [number, number, number],
    ) => ({ month: name, incomeMinor, spendingMinor, savingsMinor });

    it('sums each month in the base currency', async () => {
      expect(await report('monthly', range)).toEqual({
        currency: 'EUR',
        items: [
          month('2026-01', [0, 0, 0]),
          month('2026-02', [200_000, 2500, 50_000]),
          month('2026-03', [0, 1407, -10_000]),
          month('2026-04', [0, 200, 0]),
        ],
      });
    });

    it('still counts what is archived', async () => {
      const before = await report('monthly', range);
      for (const path of [
        `/accounts/${bank.id}`,
        `/accounts/${savings.id}`,
        `/categories/${groceries.id}`,
      ]) {
        await client.patch(path, { archived: true }).expect(200);
      }
      expect(await report('monthly', range)).toEqual(before);
    });

    it("shows nothing of another user's data", async () => {
      const stranger = await createClient(app);
      const { items } = await report('monthly', range, stranger);
      expect(items).toEqual(
        ['2026-01', '2026-02', '2026-03', '2026-04'].map((name) =>
          month(name, [0, 0, 0]),
        ),
      );
    });

    it.each([
      {},
      { from: '2026-01' },
      { from: '2026-02', to: '2026-01' },
      { from: '2020-01', to: '2026-01' },
      { from: '2026-01-01', to: '2026-02-01' },
      { ...range, userId: 'x' },
    ])('refuses %j', async (query) => {
      const { body } = await client
        .get('/reports/monthly')
        .query(query)
        .expect(400);
      expect(body.code).toBe('validation_failed');
    });
  });

  describe('spending', () => {
    const days = { from: '2026-02-01', to: '2026-03-31' };

    it('rolls subcategories up and adds up to the monthly report', async () => {
      const fruit = await createCategory(client, {
        name: 'Fruit',
        parentId: groceries.id,
      });
      const travel = await createCategory(client, { name: 'Travel' });
      // Each is 3.2827... EUR, so rounding only the sum would give 9.85.
      for (let i = 0; i < 3; i += 1) {
        await spend({
          accountId: dollars.id,
          categoryId: fruit.id,
          amountMinor: -350,
        });
      }
      await spend({ categoryId: travel.id, amountMinor: -9000 });
      await client
        .patch(`/categories/${travel.id}`, { archived: true })
        .expect(200);

      const spending = await report('spending', days);
      expect(spending).toEqual({
        currency: 'EUR',
        totalMinor: 13_891,
        items: [
          {
            categoryId: travel.id,
            name: 'Travel',
            archived: true,
            totalMinor: 9000,
            subcategories: [],
          },
          {
            categoryId: groceries.id,
            name: 'Groceries',
            archived: false,
            totalMinor: 4891,
            subcategories: [
              {
                categoryId: fruit.id,
                name: 'Fruit',
                archived: false,
                totalMinor: 984,
              },
            ],
          },
        ],
      });

      const { items } = await report('monthly', {
        from: '2026-02',
        to: '2026-03',
      });
      expect(items[0].spendingMinor + items[1].spendingMinor).toBe(
        spending.totalMinor,
      );
    });

    it('includes the first and the last day', async () => {
      const on = async (from: string, to: string) =>
        (await report('spending', { from, to })).totalMinor;
      expect(await on('2026-02-01', '2026-02-01')).toBe(3000);
      expect(await on('2026-02-02', '2026-02-28')).toBe(-500);
      expect(await on('2026-02-02', '2026-02-27')).toBe(0);
    });

    it("shows nothing of another user's data", async () => {
      const stranger = await createClient(app);
      expect(await report('spending', days, stranger)).toEqual({
        currency: 'EUR',
        totalMinor: 0,
        items: [],
      });
    });

    it('refuses a range that ends before it starts', async () => {
      await client
        .get('/reports/spending')
        .query({ from: '2026-02-02', to: '2026-02-01' })
        .expect(400);
    });
  });

  describe('net worth', () => {
    const range = { from: '2025-12', to: '2026-04' };

    it('follows the balances at each month end', async () => {
      // -15.00 USD is -14.0686... EUR.
      await spend({ amountMinor: -7, occurredOn: '2026-05-01' });
      expect(await report('net-worth', range)).toEqual({
        currency: 'EUR',
        currentMinor: 295_886,
        items: [
          { month: '2025-12', netWorthMinor: 0 },
          { month: '2026-01', netWorthMinor: 100_000 },
          { month: '2026-02', netWorthMinor: 297_500 },
          { month: '2026-03', netWorthMinor: 296_093 },
          { month: '2026-04', netWorthMinor: 295_893 },
        ],
      });
    });

    it('still counts archived accounts', async () => {
      const before = await report('net-worth', range);
      await client
        .patch(`/accounts/${bank.id}`, { archived: true })
        .expect(200);
      expect(await report('net-worth', range)).toEqual(before);
    });

    it("shows nothing of another user's data", async () => {
      const stranger = await createClient(app);
      const { currentMinor, items } = await report(
        'net-worth',
        { from: '2026-04', to: '2026-04' },
        stranger,
      );
      expect(currentMinor).toBe(0);
      expect(items).toEqual([{ month: '2026-04', netWorthMinor: 0 }]);
    });
  });
});
