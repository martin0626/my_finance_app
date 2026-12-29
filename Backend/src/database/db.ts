import type { Prisma } from '../generated/prisma/client.js';

/** What a repository runs queries on: PrismaService, or `tx` in a transaction. */
export type Db = Prisma.TransactionClient;
