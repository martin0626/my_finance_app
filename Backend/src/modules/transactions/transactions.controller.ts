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
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type CreateTransaction,
  createTransactionSchema,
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
  constructor(private readonly transactions: TransactionsService) {}

  @Post()
  @ResponseSchema(transactionSchema, HttpStatus.CREATED)
  create(
    @CurrentSession() { userId }: Session,
    @Body({ schema: createTransactionSchema }) body: CreateTransaction,
  ): Promise<Transaction> {
    return this.transactions.create(userId, body);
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
  ): Promise<Transaction> {
    return this.transactions.update(userId, id, body);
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
