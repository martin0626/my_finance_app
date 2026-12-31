import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiNoContentResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { Today } from '../../common/today.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type DailyTotals,
  type DailyTotalsQuery,
  dailyTotalsQuerySchema,
  dailyTotalsSchema,
} from '../reports/reports.schemas.js';
import { ReportsService } from '../reports/reports.service.js';
import {
  type CreateTransaction,
  createTransactionSchema,
  type FrequentExpenses,
  frequentExpensesSchema,
  type FrequentQuery,
  frequentQuerySchema,
  type ListTransactionsQuery,
  listTransactionsQuerySchema,
  type Transaction,
  type TransactionPage,
  transactionPageSchema,
  transactionSchema,
  type UpdateTransaction,
  updateTransactionSchema,
} from './transactions.schemas.js';
import { TransactionsService } from './transactions.service.js';

@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly transactions: TransactionsService,
    private readonly reports: ReportsService,
  ) {}

  @Post()
  @ResponseSchema(transactionSchema, HttpStatus.CREATED)
  create(
    @CurrentSession() { userId }: Session,
    @Body({ schema: createTransactionSchema }) body: CreateTransaction,
    @Today() today: string,
  ): Promise<Transaction> {
    return this.transactions.create(userId, body, today);
  }

  @Get()
  @ResponseSchema(transactionPageSchema)
  list(
    @CurrentSession() { userId }: Session,
    @Query({ schema: listTransactionsQuerySchema })
    query: ListTransactionsQuery,
  ): Promise<TransactionPage> {
    return this.transactions.list(userId, query);
  }

  // Before `:id`, which would match it too.
  @Get('daily-totals')
  @ResponseSchema(dailyTotalsSchema)
  getDailyTotals(
    @CurrentSession() { userId }: Session,
    @Query({ schema: dailyTotalsQuerySchema }) { month }: DailyTotalsQuery,
  ): Promise<DailyTotals> {
    return this.reports.getDailyTotals(userId, month);
  }

  @Get('frequent')
  @ResponseSchema(frequentExpensesSchema)
  listFrequent(
    @CurrentSession() { userId }: Session,
    @Query({ schema: frequentQuerySchema }) { limit }: FrequentQuery,
    @Today() today: string,
  ): Promise<FrequentExpenses> {
    return this.transactions.listFrequent(userId, limit, today);
  }

  @Get(':id')
  @ResponseSchema(transactionSchema)
  get(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<Transaction> {
    return this.transactions.get(userId, id);
  }

  @Patch(':id')
  @ResponseSchema(transactionSchema)
  update(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateTransactionSchema }) body: UpdateTransaction,
    @Today() today: string,
  ): Promise<Transaction> {
    return this.transactions.update(userId, id, body, today);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'The transaction is deleted' })
  delete(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<void> {
    return this.transactions.delete(userId, id);
  }
}
