import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import { daysBefore } from '../../common/calendar-day.js';
import { encodeCursor } from '../../common/pagination.js';
import { assertNotInFuture } from '../../common/today.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { CurrenciesService } from '../currencies/currencies.service.js';
import { assertValidAmounts } from './transaction-rules.js';
import { TransactionsRepository } from './transactions.repository.js';
import type {
  CreateTransaction,
  FrequentExpenses,
  ListTransactionsQuery,
  Transaction,
  TransactionPage,
  UpdateTransaction,
} from './transactions.schemas.js';

/** Recent enough to be a habit the user still has. */
const FREQUENT_DAYS = 60;

@Injectable()
export class TransactionsService {
  constructor(
    private readonly transactions: TransactionsRepository,
    private readonly accounts: AccountsService,
    private readonly categories: CategoriesService,
    private readonly currencies: CurrenciesService,
  ) {}

  async create(
    userId: string,
    transaction: CreateTransaction,
    today: string,
  ): Promise<Transaction> {
    assertNotInFuture(transaction.occurredOn, today);
    const { accountId, categoryId, kind, original } = transaction;
    const { currency } = await this.accounts.findOpen(userId, accountId);
    await this.assertUsableCategory(userId, categoryId, kind);
    assertValidAmounts({
      ...transaction,
      currency,
      original: original ?? null,
    });
    if (original) await this.currencies.assertSupported(original.currency);

    return this.transactions.create(transaction);
  }

  async get(userId: string, id: string): Promise<Transaction> {
    const transaction = await this.transactions.findById(userId, id);
    if (!transaction) throw transactionNotFound();
    return transaction;
  }

  async list(
    userId: string,
    query: ListTransactionsQuery,
  ): Promise<TransactionPage> {
    // One extra row tells whether there is a next page.
    const found = await this.transactions.findMany(userId, {
      ...query,
      limit: query.limit + 1,
    });
    const items = found.slice(0, query.limit);
    const last = items.at(-1);
    return {
      items,
      nextCursor:
        last && found.length > query.limit ? encodeCursor(last) : null,
    };
  }

  async listFrequent(
    userId: string,
    limit: number,
    today: string,
  ): Promise<FrequentExpenses> {
    const from = daysBefore(today, FREQUENT_DAYS);
    return { items: await this.transactions.findFrequent(userId, from, limit) };
  }

  /**
   * Also corrects an opening balance. An archived account or category only
   * matters when the transaction moves to it: old records stay editable.
   */
  async update(
    userId: string,
    id: string,
    changes: UpdateTransaction,
    today: string,
  ): Promise<Transaction> {
    const current = await this.get(userId, id);
    assertNotTransfer(current);
    const { accountId, categoryId, occurredOn, original } = changes;
    if (occurredOn && occurredOn !== current.occurredOn) {
      assertNotInFuture(occurredOn, today);
    }

    if (
      current.kind === 'adjustment' &&
      (accountId || categoryId || original)
    ) {
      throw new DomainError(
        'invalid',
        'adjustment_field_not_allowed',
        'Only the amount, date and note of an adjustment can change',
      );
    }
    if (accountId && accountId !== current.accountId) {
      const { currency } = await this.accounts.findOpen(userId, accountId);
      if (currency !== current.currency) {
        throw new DomainError(
          'invalid',
          'account_currency_mismatch',
          'The new account must have the same currency',
        );
      }
    }
    if (categoryId && categoryId !== current.categoryId) {
      await this.assertUsableCategory(userId, categoryId, current.kind);
    }
    assertValidAmounts({ ...current, ...changes });
    if (original) await this.currencies.assertSupported(original.currency);

    const updated = await this.transactions.update(userId, id, changes);
    if (!updated) throw transactionNotFound();
    return updated;
  }

  async delete(userId: string, id: string): Promise<void> {
    assertNotTransfer(await this.get(userId, id));
    if (!(await this.transactions.delete(userId, id))) {
      throw transactionNotFound();
    }
  }

  private async assertUsableCategory(
    userId: string,
    id: string,
    kind: Transaction['kind'],
  ): Promise<void> {
    const category = await this.categories.find(userId, id);
    if (category.kind !== kind) {
      throw new DomainError(
        'invalid',
        'category_kind_mismatch',
        'The category is for another kind of transaction',
      );
    }
    if (category.archived) {
      throw new DomainError(
        'conflict',
        'category_archived',
        'The category is archived',
      );
    }
  }
}

/** One side of a transfer can't change without the other. */
function assertNotTransfer({ kind, transferId }: Transaction): void {
  if (kind !== 'transfer') return;
  throw new DomainError(
    'conflict',
    'transaction_in_transfer',
    'Change or delete the transfer instead',
    { transferId },
  );
}

const transactionNotFound = () =>
  new DomainError(
    'not_found',
    'transaction_not_found',
    'Transaction not found',
  );
