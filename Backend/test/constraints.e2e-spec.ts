import { PrismaService } from '../src/database/prisma.service.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import {
  createAccount,
  createCategory,
  createClient,
} from './helpers/client.js';

/** Writes past the services, to prove the database keeps the rules by itself. */
describe('Money rules in the database (e2e)', () => {
  let app: TestApp;
  let prisma: PrismaService;
  let accountId: string;
  let categoryId: string;
  let transferId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    const client = await createClient(app);
    accountId = (await createAccount(client)).id;
    categoryId = (await createCategory(client)).id;
    const { id: userId } = client.user;
    transferId = (await prisma.transfer.create({ data: { userId } })).id;
  });

  afterAll(() => app.close());

  type Fields = Partial<Prisma.TransactionUncheckedCreateInput>;

  const insert = (fields: Fields) =>
    prisma.transaction.create({
      data: {
        accountId,
        categoryId,
        kind: 'expense',
        amountMinor: -100n,
        occurredOn: new Date('2026-01-01'),
        ...fields,
      },
    });

  const valid: Fields[] = [
    {},
    { amountMinor: 100n },
    { kind: 'income', amountMinor: 100n },
    { kind: 'adjustment', categoryId: null },
    { originalAmountMinor: -120n, originalCurrency: 'USD' },
  ];

  it('accepts what the rules allow', async () => {
    for (const fields of valid) await insert(fields);
  });

  it('gives a transfer one side of each sign', async () => {
    const side = { kind: 'transfer', categoryId: null, transferId } as const;
    await insert(side);
    await insert({ ...side, amountMinor: 100n });
    await expect(insert(side)).rejects.toMatchObject({ code: 'P2002' });
  });

  const invalid: [string, Fields][] = [
    ['amount_sign', { amountMinor: 0n }],
    ['amount_sign', { kind: 'income' }],
    ['amount_range', { amountMinor: -9007199254740992n }],
    [
      'amount_range',
      { originalAmountMinor: -9007199254740992n, originalCurrency: 'USD' },
    ],
    ['category', { categoryId: null }],
    ['category', { kind: 'adjustment' }],
    ['category', { kind: 'transfer' }],
    ['transfer', { kind: 'transfer', categoryId: null }],
    ['original', { originalAmountMinor: -120n }],
    ['original', { originalCurrency: 'USD' }],
    ['original', { originalAmountMinor: 120n, originalCurrency: 'USD' }],
    [
      'original',
      {
        kind: 'adjustment',
        categoryId: null,
        originalAmountMinor: -120n,
        originalCurrency: 'USD',
      },
    ],
  ];

  it('refuses a transfer id on another kind', async () => {
    await expect(insert({ transferId })).rejects.toThrow(
      'transactions_transfer_check',
    );
  });

  it('refuses the rest, each by its own constraint', async () => {
    for (const [name, fields] of invalid) {
      const error: unknown = await insert(fields).then(
        () => 'was accepted',
        (reason: unknown) => reason,
      );
      expect(String(error)).toContain(`transactions_${name}_check`);
    }
  });

  it('refuses a category that is its own parent', async () => {
    await expect(
      prisma.category.update({
        where: { id: categoryId },
        data: { parentId: categoryId },
      }),
    ).rejects.toThrow('categories_parent_check');
  });
});
