import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import {
  type Client,
  createAccount,
  createCategory,
  createClient,
  createTransaction,
} from './helpers/client.js';

describe('Budgets (e2e)', () => {
  let app: TestApp;
  let client: Client;
  let bank: { id: string };
  let food: { id: string };
  let fruit: { id: string };

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    client = await createClient(app);
    bank = await createAccount(client);
    food = await createCategory(client, { name: 'Food' });
    fruit = await createCategory(client, { name: 'Fruit', parentId: food.id });
  });

  afterAll(() => app.close());

  const set = (id: string, amountMinor: number, as = client) =>
    as.put(`/budgets/${id}`, { amountMinor });

  const list = async (month = '2026-03', as = client) =>
    (await as.get('/budgets').query({ month }).expect(200)).body;

  const expectError = async (
    pending: request.Test,
    status: number,
    code: string,
  ) => {
    const { body } = await pending.expect(status);
    expect(body.code).toBe(code);
  };

  it('needs a session', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/budgets?month=2026-03')
      .expect(401);
  });

  it('compares each budget with the spending of the month', async () => {
    const { body } = await set(food.id, 5000).expect(200);
    expect(body).toEqual({
      categoryId: food.id,
      amountMinor: 5000,
      currency: 'EUR',
    });
    await set(fruit.id, 1000).expect(200);
    const dollars = await createAccount(client, { currency: 'USD' });
    for (const fields of [
      { categoryId: food.id, amountMinor: -2000 },
      { categoryId: food.id, amountMinor: 300 },
      // 15.00 USD is 14.07 EUR.
      { categoryId: fruit.id, amountMinor: -1500, accountId: dollars.id },
      { categoryId: food.id, occurredOn: '2026-02-28' },
      { categoryId: food.id, occurredOn: '2026-04-01' },
    ]) {
      await createTransaction(client, { accountId: bank.id, ...fields });
    }

    const budget = (
      categoryId: string,
      amountMinor: number,
      spentMinor: number,
    ) => ({
      categoryId,
      amountMinor,
      currency: 'EUR',
      spentMinor,
      remainingMinor: amountMinor - spentMinor,
    });
    expect(await list()).toEqual({
      month: '2026-03',
      items: [budget(food.id, 5000, 3107), budget(fruit.id, 1000, 1407)],
    });
    expect((await list('2026-05')).items).toEqual([
      budget(food.id, 5000, 0),
      budget(fruit.id, 1000, 0),
    ]);
  });

  it('replaces and deletes a budget', async () => {
    await set(food.id, 5000).expect(200);
    await set(food.id, 6000).expect(200);
    expect((await list()).items).toMatchObject([{ amountMinor: 6000 }]);

    await client.delete(`/budgets/${food.id}`).expect(204);
    expect((await list()).items).toEqual([]);
    await expectError(
      client.delete(`/budgets/${food.id}`),
      404,
      'budget_not_found',
    );
  });

  it('refuses amounts and categories that make no sense', async () => {
    for (const amountMinor of [0, -100, 1.5]) {
      await expectError(set(food.id, amountMinor), 400, 'validation_failed');
    }
    const salary = await createCategory(client, { kind: 'income' });
    await expectError(set(salary.id, 100), 400, 'category_kind_mismatch');
    for (const query of [{}, { month: '2026-13' }]) {
      await expectError(
        client.get('/budgets').query(query),
        400,
        'validation_failed',
      );
    }
  });

  it('hides the budget of an archived category until it is restored', async () => {
    await set(food.id, 5000).expect(200);
    const archive = (archived: boolean) =>
      client.patch(`/categories/${food.id}`, { archived }).expect(200);

    await archive(true);
    expect((await list()).items).toEqual([]);
    await expectError(set(food.id, 1), 409, 'category_archived');
    await archive(false);
    expect((await list()).items).toMatchObject([{ amountMinor: 5000 }]);
  });

  it("keeps another user's data out of reach", async () => {
    await set(food.id, 5000).expect(200);
    const stranger = await createClient(app);

    expect((await list('2026-03', stranger)).items).toEqual([]);
    await expectError(set(food.id, 1, stranger), 404, 'category_not_found');
    await expectError(
      stranger.delete(`/budgets/${food.id}`),
      404,
      'budget_not_found',
    );
    expect((await list()).items).toMatchObject([{ amountMinor: 5000 }]);
  });

  it('has a positive amount in the database too', async () => {
    await expect(
      app.get(PrismaService).budget.create({
        data: {
          userId: client.user.id,
          categoryId: food.id,
          currency: 'EUR',
          amountMinor: 0n,
        },
      }),
    ).rejects.toThrow('budgets_amount_check');
  });
});
