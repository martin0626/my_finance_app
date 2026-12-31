import { monthOf } from '../../common/month.js';
import type { Account } from '../accounts/accounts.schemas.js';
import type { Category } from '../categories/categories.schemas.js';
import type { Transaction } from '../transactions/transactions.schemas.js';
import type {
  DailyTotals,
  MonthlyReport,
  NetWorthReport,
  SpendingReport,
} from './reports.schemas.js';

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

/** Net spending of each day that has any expense or refund. */
export function summarizeDays(
  entries: ReportEntry[],
): Pick<DailyTotals, 'totalMinor' | 'items'> {
  const byDay = new Map<string, number>();
  let totalMinor = 0;
  for (const { kind, amountMinor, occurredOn } of entries) {
    if (kind !== 'expense') continue;
    totalMinor -= amountMinor;
    byDay.set(occurredOn, (byDay.get(occurredOn) ?? 0) - amountMinor);
  }
  return {
    totalMinor,
    items: [...byDay]
      .map(([day, spentMinor]) => ({ day, spentMinor }))
      .sort((a, b) => (a.day < b.day ? -1 : 1)),
  };
}

/** Net spending by category. A subcategory also counts towards its parent. */
export function sumSpending(
  categories: Pick<Category, 'id' | 'parentId'>[],
  entries: ReportEntry[],
): Map<string, number> {
  const parents = new Map(categories.map(({ id, parentId }) => [id, parentId]));
  const totals = new Map<string, number>();
  const add = (id: string, amount: number) =>
    totals.set(id, (totals.get(id) ?? 0) + amount);

  for (const { kind, categoryId, amountMinor } of entries) {
    if (kind !== 'expense' || !categoryId) continue;
    add(categoryId, -amountMinor);
    const parentId = parents.get(categoryId);
    if (parentId) add(parentId, -amountMinor);
  }
  return totals;
}

export function summarizeSpending(
  categories: Category[],
  entries: ReportEntry[],
): Pick<SpendingReport, 'totalMinor' | 'items'> {
  const totals = sumSpending(categories, entries);
  const under = (parent: string | null) =>
    categories
      .filter(({ id, parentId }) => parentId === parent && totals.has(id))
      .map(({ id, name, archived }) => ({
        categoryId: id,
        name,
        archived,
        totalMinor: totals.get(id) ?? 0,
      }))
      .sort((a, b) => b.totalMinor - a.totalMinor);

  const items = under(null).map((item) => ({
    ...item,
    subcategories: under(item.categoryId),
  }));
  return {
    totalMinor: items.reduce((sum, { totalMinor }) => sum + totalMinor, 0),
    items,
  };
}

/** What the transactions of one account add up to in one month. */
export interface MonthlyChange {
  accountId: string;
  currency: string;
  month: string;
  amountMinor: number;
}

/** Converts the balance of each account, and then adds them up. */
export function summarizeNetWorth(
  months: string[],
  changes: MonthlyChange[],
  convert: (amountMinor: number, currency: string) => number,
): Pick<NetWorthReport, 'currentMinor' | 'items'> {
  const total = (included: MonthlyChange[]): number => {
    const balances = new Map<string, { currency: string; amount: number }>();
    for (const { accountId, currency, amountMinor } of included) {
      const amount = balances.get(accountId)?.amount ?? 0;
      balances.set(accountId, { currency, amount: amount + amountMinor });
    }
    return [...balances.values()].reduce(
      (sum, { amount, currency }) => sum + convert(amount, currency),
      0,
    );
  };
  return {
    currentMinor: total(changes),
    items: months.map((month) => ({
      month,
      netWorthMinor: total(changes.filter((change) => change.month <= month)),
    })),
  };
}
