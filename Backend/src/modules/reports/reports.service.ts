import { Injectable } from '@nestjs/common';
import {
  type DayRange,
  daysOf,
  type MonthRange,
  monthsIn,
} from '../../common/month.js';
import { CategoriesService } from '../categories/categories.service.js';
import { CurrenciesService } from '../currencies/currencies.service.js';
import type { Transaction } from '../transactions/transactions.schemas.js';
import { UsersService } from '../users/users.service.js';
import {
  type ReportEntry,
  summarizeDays,
  summarizeMonths,
  summarizeNetWorth,
  summarizeSpending,
  sumSpending,
} from './report-rules.js';
import { ReportsRepository } from './reports.repository.js';
import type {
  DailyTotals,
  MonthlyReport,
  NetWorthReport,
  SpendingReport,
} from './reports.schemas.js';

@Injectable()
export class ReportsService {
  constructor(
    private readonly reports: ReportsRepository,
    private readonly users: UsersService,
    private readonly currencies: CurrenciesService,
    private readonly categories: CategoriesService,
  ) {}

  async getMonthly(userId: string, range: MonthRange): Promise<MonthlyReport> {
    const { baseCurrency: currency } = await this.users.get(userId);
    const entries = await this.findEntries(userId, daysOf(range), currency, [
      'income',
      'expense',
      'transfer',
    ]);
    return { currency, items: summarizeMonths(monthsIn(range), entries) };
  }

  async getSpending(userId: string, days: DayRange): Promise<SpendingReport> {
    const { baseCurrency: currency } = await this.users.get(userId);
    const categories = await this.categories.list(userId, {
      includeArchived: true,
    });
    const entries = await this.findEntries(userId, days, currency, ['expense']);
    return { currency, ...summarizeSpending(categories, entries) };
  }

  async getDailyTotals(userId: string, month: string): Promise<DailyTotals> {
    const { baseCurrency: currency } = await this.users.get(userId);
    const days = daysOf({ from: month, to: month });
    const entries = await this.findEntries(userId, days, currency, ['expense']);
    return { currency, month, ...summarizeDays(entries) };
  }

  /** For budgets. Subcategories also count towards their parent. */
  async getSpentByCategory(
    userId: string,
    days: DayRange,
    currency: string,
  ): Promise<Map<string, number>> {
    const categories = await this.categories.list(userId, {
      includeArchived: true,
    });
    const entries = await this.findEntries(userId, days, currency, ['expense']);
    return sumSpending(categories, entries);
  }

  async getNetWorth(
    userId: string,
    range: MonthRange,
  ): Promise<NetWorthReport> {
    const { baseCurrency: currency } = await this.users.get(userId);
    const convert = await this.currencies.getConverter(currency);
    const changes = await this.reports.sumByMonth(userId);
    return {
      currency,
      ...summarizeNetWorth(monthsIn(range), changes, convert),
    };
  }

  /** The amounts are converted to `currency`, each one rounded by itself. */
  private async findEntries(
    userId: string,
    days: DayRange,
    currency: string,
    kinds: Transaction['kind'][],
  ): Promise<ReportEntry[]> {
    const convert = await this.currencies.getConverter(currency);
    const entries = await this.reports.findEntries(userId, days, kinds);
    return entries.map((entry) => ({
      ...entry,
      amountMinor: convert(entry.amountMinor, entry.currency),
    }));
  }
}
