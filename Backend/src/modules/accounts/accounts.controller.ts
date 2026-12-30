import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { Today } from '../../common/today.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type Account,
  type AccountList,
  accountListSchema,
  accountSchema,
  type CreateAccount,
  createAccountSchema,
  type ListAccountsQuery,
  listAccountsQuerySchema,
  type UpdateAccount,
  updateAccountSchema,
} from './accounts.schemas.js';
import { AccountsService } from './accounts.service.js';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Post()
  @ResponseSchema(accountSchema, HttpStatus.CREATED)
  create(
    @CurrentSession() { userId }: Session,
    @Body({ schema: createAccountSchema }) body: CreateAccount,
    @Today() today: string,
  ): Promise<Account> {
    return this.accounts.create(userId, body, today);
  }

  @Get()
  @ResponseSchema(accountListSchema)
  async list(
    @CurrentSession() { userId }: Session,
    @Query({ schema: listAccountsQuerySchema }) query: ListAccountsQuery,
  ): Promise<AccountList> {
    return { items: await this.accounts.list(userId, query) };
  }

  @Get(':id')
  @ResponseSchema(accountSchema)
  get(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<Account> {
    return this.accounts.get(userId, id);
  }

  @Patch(':id')
  @ResponseSchema(accountSchema)
  update(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateAccountSchema }) body: UpdateAccount,
  ): Promise<Account> {
    return this.accounts.update(userId, id, body);
  }
}
