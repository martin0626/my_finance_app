import type { Prisma } from '../../generated/prisma/client.js';

/**
 * Which accounts a user can access. Every query on accounts, or on data that
 * belongs to an account, uses this filter, so shared accounts can be added here.
 */
export const accessibleAccounts = (
  userId: string,
): Prisma.AccountWhereInput => ({ userId });
