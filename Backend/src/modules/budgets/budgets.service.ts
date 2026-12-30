import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import { daysOf } from '../../common/month.js';
import { CategoriesService } from '../categories/categories.service.js';
import { ReportsService } from '../reports/reports.service.js';
import { UsersService } from '../users/users.service.js';
import { BudgetsRepository } from './budgets.repository.js';
import type {
  Budget,
  BudgetList,
  ListBudgetsQuery,
  SetBudget,
} from './budgets.schemas.js';

@Injectable()
export class BudgetsService {
  constructor(
    private readonly budgets: BudgetsRepository,
    private readonly categories: CategoriesService,
    private readonly reports: ReportsService,
    private readonly users: UsersService,
  ) {}

  async set(
    userId: string,
    categoryId: string,
    { amountMinor }: SetBudget,
  ): Promise<Budget> {
    const category = await this.categories.find(userId, categoryId);
    if (category.kind !== 'expense') {
      throw new DomainError(
        'invalid',
        'category_kind_mismatch',
        'Only an expense category can have a budget',
      );
    }
    if (category.archived) {
      throw new DomainError(
        'conflict',
        'category_archived',
        'The category is archived',
      );
    }
    const { baseCurrency: currency } = await this.users.get(userId);
    return this.budgets.save(userId, { categoryId, amountMinor, currency });
  }

  async list(userId: string, { month }: ListBudgetsQuery): Promise<BudgetList> {
    const budgets = await this.budgets.findActive(userId);
    const days = daysOf({ from: month, to: month });

    // Budgets have one currency, unless the base currency changed in between.
    const spentIn = new Map<string, Map<string, number>>();
    for (const currency of new Set(budgets.map((budget) => budget.currency))) {
      spentIn.set(
        currency,
        await this.reports.getSpentByCategory(userId, days, currency),
      );
    }
    return {
      month,
      items: budgets.map((budget) => {
        const spentMinor =
          spentIn.get(budget.currency)?.get(budget.categoryId) ?? 0;
        return {
          ...budget,
          spentMinor,
          remainingMinor: budget.amountMinor - spentMinor,
        };
      }),
    };
  }

  async delete(userId: string, categoryId: string): Promise<void> {
    if (!(await this.budgets.delete(userId, categoryId))) {
      throw new DomainError(
        'not_found',
        'budget_not_found',
        'Budget not found',
      );
    }
  }
}
