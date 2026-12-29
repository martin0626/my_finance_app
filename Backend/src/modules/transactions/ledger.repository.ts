import { Injectable } from '@nestjs/common';
import { toDatabaseDate } from '../../common/calendar-day.js';
import { toAmountMinor } from '../../common/money.js';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import { accessibleAccounts } from '../accounts/account-access.js';

export interface NewAdjustment {
  accountId: string;
  amountMinor: number;
  occurredOn: string;
}

@Injectable()
export class LedgerRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Accounts without transactions are missing from the result. */
  async sumByAccount(
    userId: string,
    accountIds: string[],
    db: Db = this.prisma,
  ): Promise<Map<string, number>> {
    const rows = await db.transaction.groupBy({
      by: ['accountId'],
      where: {
        accountId: { in: accountIds },
        account: accessibleAccounts(userId),
      },
      _sum: { amountMinor: true },
    });
    return new Map(
      rows.map((row) => [
        row.accountId,
        toAmountMinor(row._sum.amountMinor ?? 0n),
      ]),
    );
  }

  /** The caller has checked that the account belongs to the user. */
  async createAdjustment(
    { accountId, amountMinor, occurredOn }: NewAdjustment,
    db: Db,
  ): Promise<void> {
    await db.transaction.create({
      data: {
        accountId,
        kind: 'adjustment',
        amountMinor: BigInt(amountMinor),
        occurredOn: toDatabaseDate(occurredOn),
      },
    });
  }
}
