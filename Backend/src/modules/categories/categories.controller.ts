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
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type Category,
  type CategoryList,
  categoryListSchema,
  categorySchema,
  type CreateCategory,
  createCategorySchema,
  type ListCategoriesQuery,
  listCategoriesQuerySchema,
  type UpdateCategory,
  updateCategorySchema,
} from './categories.schemas.js';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Post()
  @ResponseSchema(categorySchema, HttpStatus.CREATED)
  create(
    @CurrentSession() { userId }: Session,
    @Body({ schema: createCategorySchema }) body: CreateCategory,
  ): Promise<Category> {
    return this.categories.create(userId, body);
  }

  @Get()
  @ResponseSchema(categoryListSchema)
  async list(
    @CurrentSession() { userId }: Session,
    @Query({ schema: listCategoriesQuerySchema }) query: ListCategoriesQuery,
  ): Promise<CategoryList> {
    return { items: await this.categories.list(userId, query) };
  }

  @Patch(':id')
  @ResponseSchema(categorySchema)
  update(
    @CurrentSession() { userId }: Session,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateCategorySchema }) body: UpdateCategory,
  ): Promise<Category> {
    return this.categories.update(userId, id, body);
  }
}
