import { Injectable } from '@nestjs/common';
import { fromDatabaseDate, toDatabaseDate } from '../../common/calendar-day.js';
import { toAmountMinor } from '../../common/money.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { accessibleAccounts } from '../accounts/account-access.js';
import type {
  CreateTransaction,
  FrequentExpenses,
  ListTransactionsQuery,
  Transaction,
  UpdateTransaction,
} from './transactions.schemas.js';

const transactionFields = {
  id: true,
  accountId: true,
  categoryId: true,
  transferId: true,
  kind: true,
  amountMinor: true,
  occurredOn: true,
  note: true,
  originalAmountMinor: true,
  originalCurrency: true,
  account: { select: { currency: true } },
} as const satisfies Prisma.TransactionSelect;

type Row = Prisma.TransactionGetPayload<{ select: typeof transactionFields }>;

const toTransaction = ({
  account,
  amountMinor,
  occurredOn,
  originalAmountMinor,
  originalCurrency,
  ...row
}: Row): Transaction => ({
  ...row,
  amountMinor: toAmountMinor(amountMinor),
  currency: account.currency,
  occurredOn: fromDatabaseDate(occurredOn),
  original:
    originalAmountMinor !== null && originalCurrency !== null
      ? {
          amountMinor: toAmountMinor(originalAmountMinor),
          currency: originalCurrency,
        }
      : null,
});

/** Column values of the fields that are present. */
const toColumns = ({
  amountMinor,
  occurredOn,
  original,
  ...fields
}: UpdateTransaction) => ({
  ...fields,
  ...(amountMinor !== undefined && { amountMinor: BigInt(amountMinor) }),
  ...(occurredOn !== undefined && { occurredOn: toDatabaseDate(occurredOn) }),
  ...(original !== undefined && {
    originalAmountMinor: original && BigInt(original.amountMinor),
    originalCurrency: original && original.currency,
  }),
});

/** Prisma leaves the LIKE wildcards in `contains` as they are. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class TransactionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The caller has checked that the account and category are the user's. */
  async create({
    accountId,
    categoryId,
    kind,
    amountMinor,
    occurredOn,
    ...optional
  }: CreateTransaction): Promise<Transaction> {
    const row = await this.prisma.transaction.create({
      data: {
        ...toColumns(optional),
        accountId,
        categoryId,
        kind,
        amountMinor: BigInt(amountMinor),
        occurredOn: toDatabaseDate(occurredOn),
      },
      select: transactionFields,
    });
    return toTransaction(row);
  }

  async findById(userId: string, id: string): Promise<Transaction | null> {
    const row = await this.prisma.transaction.findFirst({
      where: { id, account: accessibleAccounts(userId) },
      select: transactionFields,
    });
    return row && toTransaction(row);
  }

  /** Newest first. Returns at most `limit` transactions. */
  async findMany(
    userId: string,
    {
      from,
      to,
      accountId,
      categoryId,
      kind,
      search,
      searchCategoryId,
      cursor,
      limit,
    }: ListTransactionsQuery,
  ): Promise<Transaction[]> {
    const filters: Prisma.TransactionWhereInput[] = [
      { account: accessibleAccounts(userId) },
    ];
    if (from) filters.push({ occurredOn: { gte: toDatabaseDate(from) } });
    if (to) filters.push({ occurredOn: { lte: toDatabaseDate(to) } });
    if (accountId) filters.push({ accountId });
    if (categoryId) {
      filters.push({
        OR: [{ categoryId }, { category: { parentId: categoryId } }],
      });
    }
    if (kind) filters.push({ kind });
    if (search) {
      filters.push({
        OR: [
          { note: { contains: escapeLike(search), mode: 'insensitive' } },
          { categoryId: { in: searchCategoryId ?? [] } },
        ],
      });
    }
    if (cursor) {
      const occurredOn = toDatabaseDate(cursor.occurredOn);
      filters.push({
        OR: [
          { occurredOn: { lt: occurredOn } },
          { occurredOn, id: { lt: cursor.id } },
        ],
      });
    }

    const rows = await this.prisma.transaction.findMany({
      where: { AND: filters },
      orderBy: [{ occurredOn: 'desc' }, { id: 'desc' }],
      take: limit,
      select: transactionFields,
    });
    return rows.map(toTransaction);
  }

  /**
   * Expenses that were repeated since `from` and could be added again now. Not
   * refunds, and not purchases abroad, because their rate changes.
   */
  async findFrequent(
    userId: string,
    from: string,
    limit: number,
  ): Promise<FrequentExpenses['items']> {
    const groups = await this.prisma.transaction.groupBy({
      by: ['accountId', 'categoryId', 'amountMinor', 'note'],
      where: {
        kind: 'expense',
        amountMinor: { lt: 0 },
        originalCurrency: null,
        occurredOn: { gte: toDatabaseDate(from) },
        account: { ...accessibleAccounts(userId), archivedAt: null },
        category: { archivedAt: null },
      },
      having: { id: { _count: { gt: 1 } } },
      orderBy: [
        { _count: { id: 'desc' } },
        { _max: { occurredOn: 'desc' } },
        { amountMinor: 'asc' },
      ],
      take: limit,
    });
    const accounts = await this.prisma.account.findMany({
      where: { id: { in: groups.map(({ accountId }) => accountId) } },
      select: { id: true, currency: true },
    });
    const currencies = new Map(accounts.map((a) => [a.id, a.currency]));
    return groups.flatMap(({ accountId, categoryId, amountMinor, note }) => {
      const currency = currencies.get(accountId);
      if (!categoryId || !currency) return [];
      return {
        accountId,
        categoryId,
        amountMinor: toAmountMinor(amountMinor),
        currency,
        note,
      };
    });
  }

  /** The caller has checked that a new account or category is the user's. */
  async update(
    userId: string,
    id: string,
    changes: UpdateTransaction,
  ): Promise<Transaction | null> {
    const [row] = await this.prisma.transaction.updateManyAndReturn({
      where: { id, account: accessibleAccounts(userId) },
      data: toColumns(changes),
      select: transactionFields,
    });
    return row ? toTransaction(row) : null;
  }

  /** Returns whether there was anything to delete. */
  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.transaction.deleteMany({
      where: { id, account: accessibleAccounts(userId) },
    });
    return count > 0;
  }
}
