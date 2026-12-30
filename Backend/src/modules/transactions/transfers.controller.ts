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
} from '@nestjs/common';
import { ApiNoContentResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { Today } from '../../common/today.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type CreateTransfer,
  createTransferSchema,
  type Transfer,
  transferSchema,
  type UpdateTransfer,
  updateTransferSchema,
} from './transfers.schemas.js';
import { TransfersService } from './transfers.service.js';

/** There is no list: `GET /transactions?kind=transfer` has both sides. */
@Controller('transfers')
export class TransfersController {
  constructor(private readonly transfers: TransfersService) {}

  @Post()
  @ResponseSchema(transferSchema, HttpStatus.CREATED)
  create(
    @CurrentSession() { userId }: Session,
    @Body({ schema: createTransferSchema }) body: CreateTransfer,
    @Today() today: string,
  ): Promise<Transfer> {
    return this.transfers.create(userId, body, today);
  }

  @Get(':id')
  @ResponseSchema(transferSchema)
  get(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<Transfer> {
    return this.transfers.get(userId, id);
  }

  @Patch(':id')
  @ResponseSchema(transferSchema)
  update(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateTransferSchema }) body: UpdateTransfer,
    @Today() today: string,
  ): Promise<Transfer> {
    return this.transfers.update(userId, id, body, today);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'The transfer is deleted' })
  delete(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<void> {
    return this.transfers.delete(userId, id);
  }
}
