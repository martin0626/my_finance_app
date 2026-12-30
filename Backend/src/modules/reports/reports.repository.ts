import { Injectable } from '@nestjs/common';
import { fromDatabaseDate, toDatabaseDate } from '../../common/calendar-day.js';
import { toAmountMinor } from '../../common/money.js';
import type { DayRange } from '../../common/month.js';
import { PrismaService } from '../../database/prisma.service.js';
import { accessibleAccounts } from '../accounts/account-access.js';
import type { Transaction } from '../transactions/transactions.schemas.js';
import type { ReportEntry } from './report-rules.js';

/** An entry in the currency of its account, before conversion. */
export type StoredEntry = ReportEntry & Pick<Transaction, 'currency'>;

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * One by one instead of summed, because each transaction is converted and
   * rounded before adding up. Archived accounts and categories count too.
   */
  async findEntries(
    userId: string,
    { from, to }: DayRange,
    kinds: Transaction['kind'][],
  ): Promise<StoredEntry[]> {
    const rows = await this.prisma.transaction.findMany({
      where: {
        account: accessibleAccounts(userId),
        occurredOn: { gte: toDatabaseDate(from), lte: toDatabaseDate(to) },
        kind: { in: kinds },
      },
      select: {
        kind: true,
        amountMinor: true,
        occurredOn: true,
        categoryId: true,
        account: { select: { type: true, currency: true } },
      },
    });
    return rows.map(({ account, amountMinor, occurredOn, ...row }) => ({
      ...row,
      amountMinor: toAmountMinor(amountMinor),
      occurredOn: fromDatabaseDate(occurredOn),
      accountType: account.type,
      currency: account.currency,
    }));
  }
}
