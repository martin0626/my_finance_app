import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service.js';
import { CategoriesService } from '../src/modules/categories/categories.service.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import { type Client, createCategory, createClient } from './helpers/client.js';

describe('Categories (e2e)', () => {
  let app: TestApp;
  let client: Client;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    client = await createClient(app);
  });

  afterAll(() => app.close());

  const names = async (query = '') => {
    const { body } = await client.get(`/categories${query}`).expect(200);
    return body.items.map(({ name }: { name: string }) => name);
  };

  const expectError = async (
    pending: request.Test,
    status: number,
    code: string,
  ) => {
    const { body } = await pending.expect(status);
    expect(body.code).toBe(code);
  };

  it('needs a session', async () => {
    await request(app.getHttpServer()).get('/api/v1/categories').expect(401);
  });

  it('creates, lists and renames categories and subcategories', async () => {
    const transport = await createCategory(client, { name: 'Transport' });
    expect(transport).toEqual({
      id: expect.any(String),
      name: 'Transport',
      defaultKey: null,
      icon: 'tag',
      kind: 'expense',
      parentId: null,
      archived: false,
    });
    const fuel = await createCategory(client, {
      name: 'Fuel',
      parentId: transport.id,
    });
    expect(fuel.parentId).toBe(transport.id);

    await client
      .patch(`/categories/${fuel.id}`, { name: 'Petrol' })
      .expect(200);
    expect(await names()).toEqual(['Petrol', 'Transport']);
  });

  it('keeps the key of a default category until it gets another name', async () => {
    await app
      .get(CategoriesService)
      .ensureDefaults(client.user.id, app.get(PrismaService));
    await createCategory(client, { name: 'Books', icon: 'ticket' });
    // The defaults come first, in their own order.
    expect(await names()).toEqual([
      'Salary',
      'Gift',
      'Other income',
      'Groceries',
      'Eating out',
      'Transport',
      'Home and bills',
      'Shopping',
      'Health',
      'Books',
    ]);

    const { body: before } = await client.get('/categories').expect(200);
    const groceries = before.items[3];
    expect(groceries).toMatchObject({
      defaultKey: 'groceries',
      icon: 'basket',
    });
    const update = async (changes: object) =>
      (await client.patch(`/categories/${groceries.id}`, changes).expect(200))
        .body;
    expect(await update({ icon: 'bag', name: 'Groceries' })).toMatchObject({
      defaultKey: 'groceries',
      icon: 'bag',
    });
    expect(await update({ name: 'Food' })).toMatchObject({
      defaultKey: null,
      icon: 'bag',
    });
    await client
      .patch(`/categories/${groceries.id}`, { icon: 'x' })
      .expect(400);
  });

  it('nests one level deep and keeps the kind of the parent', async () => {
    const parent = await createCategory(client, { name: 'Parent' });
    const child = await createCategory(client, { parentId: parent.id });
    const other = await createCategory(client, { name: 'Other' });
    const income = await createCategory(client, { kind: 'income' });
    const create = (fields: object) =>
      client.post('/categories', { name: 'New', kind: 'expense', ...fields });
    const move = (id: string, parentId: string | null) =>
      client.patch(`/categories/${id}`, { parentId });

    await expectError(create({ parentId: child.id }), 400, 'category_too_deep');
    await expectError(move(other.id, child.id), 400, 'category_too_deep');
    await expectError(move(other.id, other.id), 400, 'category_too_deep');
    await expectError(move(parent.id, other.id), 400, 'category_too_deep');
    await expectError(
      create({ parentId: income.id }),
      400,
      'category_kind_mismatch',
    );
    await expectError(move(other.id, income.id), 400, 'category_kind_mismatch');
    await client
      .patch(`/categories/${other.id}`, { kind: 'income' })
      .expect(400);

    const { body } = await move(child.id, null).expect(200);
    expect(body.parentId).toBeNull();
  });

  it('archives a category with its subcategories', async () => {
    const parent = await createCategory(client, { name: 'Parent' });
    const child = await createCategory(client, {
      name: 'Child',
      parentId: parent.id,
    });
    const setArchived = (id: string, archived: boolean) =>
      client.patch(`/categories/${id}`, { archived });

    await setArchived(parent.id, true).expect(200);
    expect(await names()).toEqual([]);
    expect(await names('?includeArchived=true')).toEqual(['Child', 'Parent']);

    // An active subcategory needs an active parent.
    await expectError(setArchived(child.id, false), 409, 'category_archived');
    await client.patch(`/categories/${child.id}`, { name: 'Kid' }).expect(200);
    await setArchived(parent.id, false).expect(200);
    await setArchived(child.id, false).expect(200);
    expect(await names()).toEqual(['Kid', 'Parent']);
  });

  it("hides another user's categories, also as a parent", async () => {
    const mine = await createCategory(client);
    const stranger = await createClient(app);
    const theirs = await createCategory(stranger, { name: 'Theirs' });

    const { body } = await stranger.get('/categories?includeArchived=true');
    expect(body.items).toEqual([theirs]);
    for (const id of [mine.id, randomUUID()]) {
      for (const pending of [
        stranger.patch(`/categories/${id}`, { name: 'Taken' }),
        stranger.patch(`/categories/${theirs.id}`, { parentId: id }),
        stranger.post('/categories', {
          name: 'New',
          kind: 'expense',
          parentId: id,
        }),
      ]) {
        await expectError(pending, 404, 'category_not_found');
      }
    }
    expect(await names()).toEqual([mine.name]);
  });
});
