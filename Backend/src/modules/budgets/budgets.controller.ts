import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import { ApiNoContentResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type Budget,
  type BudgetList,
  budgetListSchema,
  budgetSchema,
  type ListBudgetsQuery,
  listBudgetsQuerySchema,
  type SetBudget,
  setBudgetSchema,
} from './budgets.schemas.js';
import { BudgetsService } from './budgets.service.js';

@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}

  @Get()
  @ResponseSchema(budgetListSchema)
  list(
    @CurrentSession() { userId }: Session,
    @Query({ schema: listBudgetsQuerySchema }) query: ListBudgetsQuery,
  ): Promise<BudgetList> {
    return this.budgets.list(userId, query);
  }

  /** Creates the budget of a category, or replaces it. */
  @Put(':categoryId')
  @ResponseSchema(budgetSchema)
  set(
    @CurrentSession() { userId }: Session,
    @Param('categoryId', { schema: z.uuid() }) categoryId: string,
    @Body({ schema: setBudgetSchema }) body: SetBudget,
  ): Promise<Budget> {
    return this.budgets.set(userId, categoryId, body);
  }

  @Delete(':categoryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'The budget is deleted' })
  delete(
    @CurrentSession() { userId }: Session,
    @Param('categoryId', { schema: z.uuid() }) categoryId: string,
  ): Promise<void> {
    return this.budgets.delete(userId, categoryId);
  }
}
