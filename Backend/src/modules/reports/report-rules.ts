import { monthOf } from '../../common/month.js';
import type { Account } from '../accounts/accounts.schemas.js';
import type { Transaction } from '../transactions/transactions.schemas.js';
import type { MonthlyReport } from './reports.schemas.js';

/** A transaction with its amount already in the currency of the report. */
export type ReportEntry = Pick<
  Transaction,
  'kind' | 'amountMinor' | 'occurredOn' | 'categoryId'
> & { accountType: Account['type'] };

const SAVINGS_TYPES: readonly Account['type'][] = ['savings', 'investment'];

/** Adjustments, such as opening balances, count as nothing here. */
export function summarizeMonths(
  months: string[],
  entries: ReportEntry[],
): MonthlyReport['items'] {
  const byMonth = new Map(
    months.map((month) => [
      month,
      { month, incomeMinor: 0, spendingMinor: 0, savingsMinor: 0 },
    ]),
  );
  for (const { kind, amountMinor, occurredOn, accountType } of entries) {
    const summary = byMonth.get(monthOf(occurredOn));
    if (!summary) continue;
    if (kind === 'income') summary.incomeMinor += amountMinor;
    if (kind === 'expense') summary.spendingMinor -= amountMinor;
    if (kind === 'transfer' && SAVINGS_TYPES.includes(accountType)) {
      summary.savingsMinor += amountMinor;
    }
  }
  return [...byMonth.values()];
}
