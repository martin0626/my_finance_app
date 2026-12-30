import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import { assertNotInFuture } from '../../common/today.js';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AccountsService } from '../accounts/accounts.service.js';
import {
  assertDifferentAccounts,
  resolveReceivedAmount,
} from './transfer-rules.js';
import { TransfersRepository } from './transfers.repository.js';
import type {
  CreateTransfer,
  Transfer,
  UpdateTransfer,
} from './transfers.schemas.js';

@Injectable()
export class TransfersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transfers: TransfersRepository,
    private readonly accounts: AccountsService,
  ) {}

  async create(
    userId: string,
    transfer: CreateTransfer,
    today: string,
  ): Promise<Transfer> {
    assertNotInFuture(transfer.occurredOn, today);
    assertDifferentAccounts(transfer);
    const from = await this.accounts.findOpen(userId, transfer.fromAccountId);
    const to = await this.accounts.findOpen(userId, transfer.toAccountId);
    const receivedAmountMinor = resolveReceivedAmount({
      ...transfer,
      currency: from.currency,
      receivedCurrency: to.currency,
    });

    return this.prisma.$transaction((tx) =>
      this.transfers.create(
        userId,
        { ...transfer, receivedAmountMinor, note: transfer.note ?? null },
        tx,
      ),
    );
  }

  async get(userId: string, id: string): Promise<Transfer> {
    const transfer = await this.transfers.findById(userId, id);
    if (!transfer) throw transferNotFound();
    return transfer;
  }

  /** An archived account only matters when the transfer moves to it. */
  update(
    userId: string,
    id: string,
    changes: UpdateTransfer,
    today: string,
  ): Promise<Transfer> {
    return this.prisma.$transaction(async (tx) => {
      if (!(await this.transfers.touch(userId, id, tx))) {
        throw transferNotFound();
      }
      const current = await this.transfers.findById(userId, id, tx);
      if (!current) throw transferNotFound();

      const next = { ...current, ...changes };
      assertDifferentAccounts(next);
      if (next.occurredOn !== current.occurredOn) {
        assertNotInFuture(next.occurredOn, today);
      }
      if (next.fromAccountId !== current.fromAccountId) {
        await this.assertCanMoveTo(
          userId,
          next.fromAccountId,
          current.currency,
          tx,
        );
      }
      if (next.toAccountId !== current.toAccountId) {
        await this.assertCanMoveTo(
          userId,
          next.toAccountId,
          current.receivedCurrency,
          tx,
        );
      }
      const sameCurrency = current.currency === current.receivedCurrency;
      const receivedAmountMinor = resolveReceivedAmount({
        ...next,
        // The stored amount only counts when it can differ from the sent one.
        receivedAmountMinor: sameCurrency
          ? changes.receivedAmountMinor
          : next.receivedAmountMinor,
      });

      const updated = { ...next, receivedAmountMinor };
      await this.transfers.update(userId, id, updated, tx);
      return updated;
    });
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.transfers.delete(userId, id))) throw transferNotFound();
  }

  private async assertCanMoveTo(
    userId: string,
    accountId: string,
    currency: string,
    tx: Db,
  ): Promise<void> {
    const account = await this.accounts.findOpen(userId, accountId, tx);
    if (account.currency !== currency) {
      throw new DomainError(
        'invalid',
        'account_currency_mismatch',
        'The new account must have the same currency',
      );
    }
  }
}

const transferNotFound = () =>
  new DomainError('not_found', 'transfer_not_found', 'Transfer not found');
