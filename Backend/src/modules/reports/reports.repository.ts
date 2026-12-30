import { Injectable } from '@nestjs/common';
import { fromDatabaseDate, toDatabaseDate } from '../../common/calendar-day.js';
import { toAmountMinor } from '../../common/money.js';
import type { DayRange } from '../../common/month.js';
import { PrismaService } from '../../database/prisma.service.js';
import { accessibleAccounts } from '../accounts/account-access.js';
import type { Transaction } from '../transactions/transactions.schemas.js';
import type { MonthlyChange, ReportEntry } from './report-rules.js';

/** An entry in the currency of its account, before conversion. */
export type StoredEntry = ReportEntry & Pick<Transaction, 'currency'>;

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The whole history, because a balance needs all that came before. */
  async sumByMonth(userId: string): Promise<MonthlyChange[]> {
    const accounts = await this.prisma.account.findMany({
      where: accessibleAccounts(userId),
      select: { id: true },
    });
    const ids = accounts.map(({ id }) => id);
    const rows = await this.prisma.$queryRaw<
      (Omit<MonthlyChange, 'amountMinor'> & { amountMinor: bigint })[]
    >`
      SELECT
        a."id" AS "accountId",
        a."currency",
        to_char(t."occurred_on"::timestamp, 'YYYY-MM') AS "month",
        SUM(t."amount_minor")::bigint AS "amountMinor"
      FROM "transactions" t
      JOIN "accounts" a ON a."id" = t."account_id"
      WHERE a."id" = ANY(${ids}::uuid[])
      GROUP BY a."id", "month"
    `;
    return rows.map((row) => ({
      ...row,
      amountMinor: toAmountMinor(row.amountMinor),
    }));
  }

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
