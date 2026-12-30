import { Injectable } from '@nestjs/common';
import { fromDatabaseDate, toDatabaseDate } from '../../common/calendar-day.js';
import { toAmountMinor } from '../../common/money.js';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { Transfer } from './transfers.schemas.js';

/** What is stored. The currencies come from the accounts. */
export type TransferValues = Omit<
  Transfer,
  'id' | 'currency' | 'receivedCurrency'
>;

const transferFields = {
  id: true,
  transactions: {
    select: {
      accountId: true,
      amountMinor: true,
      occurredOn: true,
      note: true,
      account: { select: { currency: true } },
    },
  },
} as const satisfies Prisma.TransferSelect;

type Row = Prisma.TransferGetPayload<{ select: typeof transferFields }>;

const toTransfer = ({ id, transactions }: Row): Transfer => {
  const from = transactions.find(({ amountMinor }) => amountMinor < 0n);
  const to = transactions.find(({ amountMinor }) => amountMinor > 0n);
  if (!from || !to) throw new Error(`Transfer ${id} doesn't have two sides`);
  return {
    id,
    fromAccountId: from.accountId,
    toAccountId: to.accountId,
    amountMinor: toAmountMinor(-from.amountMinor),
    currency: from.account.currency,
    receivedAmountMinor: toAmountMinor(to.amountMinor),
    receivedCurrency: to.account.currency,
    occurredOn: fromDatabaseDate(from.occurredOn),
    note: from.note,
  };
};

/** The two transactions of a transfer. The date and note are on both. */
const toSides = ({
  fromAccountId,
  toAccountId,
  amountMinor,
  receivedAmountMinor,
  occurredOn,
  note,
}: TransferValues) => {
  const shared = { occurredOn: toDatabaseDate(occurredOn), note };
  return {
    from: {
      ...shared,
      accountId: fromAccountId,
      amountMinor: -BigInt(amountMinor),
    },
    to: {
      ...shared,
      accountId: toAccountId,
      amountMinor: BigInt(receivedAmountMinor),
    },
  };
};

@Injectable()
export class TransfersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The caller has checked that both accounts are the user's. */
  async create(
    userId: string,
    values: TransferValues,
    db: Db,
  ): Promise<Transfer> {
    const { from, to } = toSides(values);
    const row = await db.transfer.create({
      data: {
        userId,
        transactions: {
          create: [
            { ...from, kind: 'transfer' },
            { ...to, kind: 'transfer' },
          ],
        },
      },
      select: transferFields,
    });
    return toTransfer(row);
  }

  async findById(
    userId: string,
    id: string,
    db: Db = this.prisma,
  ): Promise<Transfer | null> {
    const row = await db.transfer.findFirst({
      where: { id, userId },
      select: transferFields,
    });
    return row && toTransfer(row);
  }

  /**
   * Marks the transfer as changed. The row stays locked until `tx` ends, so
   * two changes at once can't mix. Returns whether the transfer exists.
   */
  async touch(userId: string, id: string, tx: Db): Promise<boolean> {
    const { count } = await tx.transfer.updateMany({
      where: { id, userId },
      data: { updatedAt: new Date() },
    });
    return count > 0;
  }

  /** The caller has checked the accounts, and holds the lock of `touch`. */
  async update(
    userId: string,
    id: string,
    values: TransferValues,
    tx: Db,
  ): Promise<void> {
    const { from, to } = toSides(values);
    const side = { transferId: id, transfer: { userId } };
    await tx.transaction.updateMany({
      where: { ...side, amountMinor: { lt: 0 } },
      data: from,
    });
    await tx.transaction.updateMany({
      where: { ...side, amountMinor: { gt: 0 } },
      data: to,
    });
  }

  /** Both transactions go with it. Returns whether there was one to delete. */
  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.transfer.deleteMany({
      where: { id, userId },
    });
    return count > 0;
  }
}
