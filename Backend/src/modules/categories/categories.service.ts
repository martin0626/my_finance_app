import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import { CategoriesRepository } from './categories.repository.js';
import type {
  Category,
  CreateCategory,
  ListCategoriesQuery,
  UpdateCategory,
} from './categories.schemas.js';
import { DEFAULT_CATEGORIES } from './default-categories.js';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesRepository,
  ) {}

  /**
   * Categories are never deleted, so having none means the user is new, or
   * signed in before categories existed.
   */
  async ensureDefaults(userId: string, tx: Db): Promise<void> {
    if (await this.categories.hasAny(userId, tx)) return;
    await this.categories.createMany(userId, DEFAULT_CATEGORIES, tx);
  }

  async create(userId: string, category: CreateCategory): Promise<Category> {
    if (category.parentId) {
      await this.assertCanBeParent(userId, category.parentId, category.kind);
    }
    return this.categories.create(userId, category);
  }

  list(userId: string, query: ListCategoriesQuery): Promise<Category[]> {
    return this.categories.findMany(userId, query);
  }

  async find(userId: string, id: string, tx?: Db): Promise<Category> {
    const category = await this.categories.findById(userId, id, tx);
    if (!category) throw categoryNotFound();
    return category;
  }

  update(
    userId: string,
    id: string,
    changes: UpdateCategory,
  ): Promise<Category> {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.find(userId, id, tx);
      const next = { ...current, ...changes };

      // An active category always has an active parent, also after a restore.
      if (next.parentId && (changes.parentId || !next.archived)) {
        await this.assertCanBeParent(userId, next.parentId, next.kind, tx);
      }
      if (
        changes.parentId &&
        (changes.parentId === id ||
          (await this.categories.hasChildren(userId, id, tx)))
      ) {
        throw tooDeep();
      }

      if (changes.archived) {
        await this.categories.archiveChildren(userId, id, tx);
      }
      const isRenamed = next.name !== current.name;
      const updated = await this.categories.update(
        userId,
        id,
        // Its own name counts from now on, not the translated one.
        { ...changes, ...(isRenamed && { defaultKey: null }) },
        tx,
      );
      if (!updated) throw categoryNotFound();
      return updated;
    });
  }

  private async assertCanBeParent(
    userId: string,
    parentId: string,
    kind: Category['kind'],
    tx?: Db,
  ): Promise<void> {
    const parent = await this.find(userId, parentId, tx);
    if (parent.parentId) throw tooDeep();
    if (parent.kind !== kind) {
      throw new DomainError(
        'invalid',
        'category_kind_mismatch',
        'A subcategory must have the same kind as its parent',
      );
    }
    if (parent.archived) {
      throw new DomainError(
        'conflict',
        'category_archived',
        'The parent category is archived',
      );
    }
  }
}

const categoryNotFound = () =>
  new DomainError('not_found', 'category_not_found', 'Category not found');

const tooDeep = () =>
  new DomainError(
    'invalid',
    'category_too_deep',
    'Categories can only be nested one level deep',
  );
