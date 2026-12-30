import { Injectable } from '@nestjs/common';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import { accessibleAccounts } from './account-access.js';
import type { Account, UpdateAccount } from './accounts.schemas.js';

/** An account as stored. The balance is calculated, so it isn't here. */
export type StoredAccount = Omit<Account, 'balanceMinor'>;

export type NewAccount = Pick<Account, 'name' | 'type' | 'currency'>;

const accountFields = {
  id: true,
  name: true,
  type: true,
  currency: true,
  archivedAt: true,
} as const;

const toAccount = ({
  archivedAt,
  ...account
}: Omit<StoredAccount, 'archived'> & {
  archivedAt: Date | null;
}): StoredAccount => ({ ...account, archived: archivedAt !== null });

@Injectable()
export class AccountsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    account: NewAccount,
    db: Db,
  ): Promise<StoredAccount> {
    return toAccount(
      await db.account.create({
        data: { ...account, userId },
        select: accountFields,
      }),
    );
  }

  async findMany(
    userId: string,
    { includeArchived }: { includeArchived: boolean },
  ): Promise<StoredAccount[]> {
    const rows = await this.prisma.account.findMany({
      where: {
        ...accessibleAccounts(userId),
        ...(!includeArchived && { archivedAt: null }),
      },
      orderBy: { id: 'asc' },
      select: accountFields,
    });
    return rows.map(toAccount);
  }

  async findById(
    userId: string,
    id: string,
    db: Db = this.prisma,
  ): Promise<StoredAccount | null> {
    const row = await db.account.findFirst({
      where: { ...accessibleAccounts(userId), id },
      select: accountFields,
    });
    return row && toAccount(row);
  }

  async update(
    userId: string,
    id: string,
    { archived, ...changes }: UpdateAccount,
  ): Promise<StoredAccount | null> {
    const [row] = await this.prisma.account.updateManyAndReturn({
      where: { ...accessibleAccounts(userId), id },
      data: {
        ...changes,
        ...(archived !== undefined && {
          archivedAt: archived ? new Date() : null,
        }),
      },
      select: accountFields,
    });
    return row ? toAccount(row) : null;
  }
}
