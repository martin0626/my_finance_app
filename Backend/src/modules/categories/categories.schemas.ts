import { z } from 'zod';
import { textSchema } from '../../common/text.js';

export const categoryKindSchema = z.enum(['income', 'expense']);

/** The categories every user starts with. */
export const categoryKeySchema = z.enum([
  'groceries',
  'eating_out',
  'transport',
  'home_and_bills',
  'shopping',
  'health',
  'salary',
  'gift',
  'other_income',
]);

export const categoryIconSchema = z.enum([
  'basket',
  'cup',
  'bus',
  'house',
  'bag',
  'heart',
  'briefcase',
  'gift',
  'coins',
  'bolt',
  'ticket',
  'plane',
  'tag',
]);

const nameSchema = textSchema(100);

export const createCategorySchema = z
  .strictObject({
    name: nameSchema,
    kind: categoryKindSchema,
    /** Makes it a subcategory. The parent must be of the same kind. */
    parentId: z.uuid().optional(),
    /** Leave out for the plain `tag`. */
    icon: categoryIconSchema.optional(),
  })
  .meta({ id: 'CreateCategory' });

export type CreateCategory = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z
  .strictObject({
    /** A new name makes a default category the user's own. */
    name: nameSchema,
    icon: categoryIconSchema,
    /** `null` makes it a top-level category. */
    parentId: z.uuid().nullable(),
    /** Archiving a category also archives its subcategories. */
    archived: z.boolean(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update')
  .meta({ id: 'UpdateCategory' });

export type UpdateCategory = z.infer<typeof updateCategorySchema>;

export const listCategoriesQuerySchema = z.strictObject({
  includeArchived: z.stringbool().default(false),
});

export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;

export const categorySchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    /**
     * Set on a default category that the user hasn't renamed. Show a translated
     * name for it instead of `name`.
     */
    defaultKey: categoryKeySchema.nullable(),
    icon: categoryIconSchema,
    kind: categoryKindSchema,
    parentId: z.uuid().nullable(),
    archived: z.boolean(),
  })
  .meta({ id: 'Category' });

export type Category = z.infer<typeof categorySchema>;

/** One user has a few dozen categories, so the list has no pagination. */
export const categoryListSchema = z
  .object({ items: z.array(categorySchema) })
  .meta({ id: 'CategoryList' });

export type CategoryList = z.infer<typeof categoryListSchema>;
