import { Injectable } from '@nestjs/common';
import { toAmountMinor } from '../../common/money.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { Budget } from './budgets.schemas.js';

const budgetFields = {
  categoryId: true,
  amountMinor: true,
  currency: true,
} as const;

const toBudget = ({
  amountMinor,
  ...budget
}: Omit<Budget, 'amountMinor'> & { amountMinor: bigint }): Budget => ({
  ...budget,
  amountMinor: toAmountMinor(amountMinor),
});

@Injectable()
export class BudgetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The caller has checked that the category is the user's. */
  async save(
    userId: string,
    { categoryId, currency, ...budget }: Budget,
  ): Promise<Budget> {
    const values = { currency, amountMinor: BigInt(budget.amountMinor) };
    return toBudget(
      await this.prisma.budget.upsert({
        where: { categoryId, userId },
        create: { ...values, categoryId, userId },
        update: values,
        select: budgetFields,
      }),
    );
  }

  /** Without the budgets of archived categories. */
  async findActive(userId: string): Promise<Budget[]> {
    const rows = await this.prisma.budget.findMany({
      where: { userId, category: { archivedAt: null } },
      orderBy: { id: 'asc' },
      select: budgetFields,
    });
    return rows.map(toBudget);
  }

  /** Returns whether there was anything to delete. */
  async delete(userId: string, categoryId: string): Promise<boolean> {
    const { count } = await this.prisma.budget.deleteMany({
      where: { userId, categoryId },
    });
    return count > 0;
  }
}
