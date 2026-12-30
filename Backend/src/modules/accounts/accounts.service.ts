import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import { assertNotInFuture } from '../../common/today.js';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import { CurrenciesService } from '../currencies/currencies.service.js';
import { LedgerService } from '../transactions/ledger.service.js';
import {
  AccountsRepository,
  type StoredAccount,
} from './accounts.repository.js';
import type {
  Account,
  CreateAccount,
  ListAccountsQuery,
  UpdateAccount,
} from './accounts.schemas.js';

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountsRepository,
    private readonly currencies: CurrenciesService,
    private readonly ledger: LedgerService,
  ) {}

  async create(
    userId: string,
    { openingBalance, ...account }: CreateAccount,
    today: string,
  ): Promise<Account> {
    if (openingBalance) assertNotInFuture(openingBalance.occurredOn, today);
    await this.currencies.assertSupported(account.currency);

    return this.prisma.$transaction(async (tx) => {
      const created = await this.accounts.create(userId, account, tx);
      if (openingBalance) {
        await this.ledger.recordOpeningBalance(
          { ...openingBalance, accountId: created.id },
          tx,
        );
      }
      return { ...created, balanceMinor: openingBalance?.amountMinor ?? 0 };
    });
  }

  async list(userId: string, query: ListAccountsQuery): Promise<Account[]> {
    const accounts = await this.accounts.findMany(userId, query);
    return this.withBalances(userId, accounts);
  }

  async get(userId: string, id: string): Promise<Account> {
    return this.withBalance(userId, await this.find(userId, id));
  }

  async update(
    userId: string,
    id: string,
    changes: UpdateAccount,
  ): Promise<Account> {
    const account = await this.accounts.update(userId, id, changes);
    if (!account) throw accountNotFound();
    return this.withBalance(userId, account);
  }

  /** The account without its balance, for checks by other modules. */
  async find(userId: string, id: string, tx?: Db): Promise<StoredAccount> {
    const account = await this.accounts.findById(userId, id, tx);
    if (!account) throw accountNotFound();
    return account;
  }

  /** For a new transaction: an archived account takes none. */
  async findOpen(userId: string, id: string, tx?: Db): Promise<StoredAccount> {
    const account = await this.find(userId, id, tx);
    if (account.archived) {
      throw new DomainError(
        'conflict',
        'account_archived',
        'The account is archived',
      );
    }
    return account;
  }

  private async withBalance(
    userId: string,
    account: StoredAccount,
  ): Promise<Account> {
    const balances = await this.ledger.getBalances(userId, [account.id]);
    return { ...account, balanceMinor: balances.get(account.id) ?? 0 };
  }

  private async withBalances(
    userId: string,
    accounts: StoredAccount[],
  ): Promise<Account[]> {
    const balances = await this.ledger.getBalances(
      userId,
      accounts.map(({ id }) => id),
    );
    return accounts.map((account) => ({
      ...account,
      balanceMinor: balances.get(account.id) ?? 0,
    }));
  }
}

const accountNotFound = () =>
  new DomainError('not_found', 'account_not_found', 'Account not found');
