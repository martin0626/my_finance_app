import { Injectable } from '@nestjs/common';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import type {
  Category,
  CreateCategory,
  UpdateCategory,
} from './categories.schemas.js';

export type NewCategory = CreateCategory &
  Partial<Pick<Category, 'defaultKey'>>;

const categoryFields = {
  id: true,
  name: true,
  defaultKey: true,
  icon: true,
  kind: true,
  parentId: true,
  archivedAt: true,
} as const;

const toCategory = ({
  archivedAt,
  ...category
}: Omit<Category, 'archived'> & { archivedAt: Date | null }): Category => ({
  ...category,
  archived: archivedAt !== null,
});

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, category: NewCategory): Promise<Category> {
    return toCategory(
      await this.prisma.category.create({
        data: { ...category, userId },
        select: categoryFields,
      }),
    );
  }

  async createMany(
    userId: string,
    categories: readonly NewCategory[],
    db: Db,
  ): Promise<void> {
    await db.category.createMany({
      data: categories.map((category) => ({ ...category, userId })),
    });
  }

  async hasAny(userId: string, db: Db): Promise<boolean> {
    return (await db.category.count({ where: { userId } })) > 0;
  }

  async findMany(
    userId: string,
    { includeArchived }: { includeArchived: boolean },
  ): Promise<Category[]> {
    const rows = await this.prisma.category.findMany({
      where: { userId, ...(!includeArchived && { archivedAt: null }) },
      // The defaults come first, in the order of their enum.
      orderBy: [
        { kind: 'asc' },
        { defaultKey: { sort: 'asc', nulls: 'last' } },
        { name: 'asc' },
        { id: 'asc' },
      ],
      select: categoryFields,
    });
    return rows.map(toCategory);
  }

  async findById(
    userId: string,
    id: string,
    db: Db = this.prisma,
  ): Promise<Category | null> {
    const row = await db.category.findFirst({
      where: { userId, id },
      select: categoryFields,
    });
    return row && toCategory(row);
  }

  async hasChildren(userId: string, id: string, db: Db): Promise<boolean> {
    return (await db.category.count({ where: { userId, parentId: id } })) > 0;
  }

  async update(
    userId: string,
    id: string,
    {
      archived,
      ...changes
    }: UpdateCategory & Partial<Pick<Category, 'defaultKey'>>,
    db: Db,
  ): Promise<Category | null> {
    const [row] = await db.category.updateManyAndReturn({
      where: { userId, id },
      data: {
        ...changes,
        ...(archived !== undefined && {
          archivedAt: archived ? new Date() : null,
        }),
      },
      select: categoryFields,
    });
    return row ? toCategory(row) : null;
  }

  async archiveChildren(userId: string, id: string, db: Db): Promise<void> {
    await db.category.updateMany({
      where: { userId, parentId: id, archivedAt: null },
      data: { archivedAt: new Date() },
    });
  }
}
