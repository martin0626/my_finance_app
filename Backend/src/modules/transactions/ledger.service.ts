import { Injectable } from '@nestjs/common';
import type { Db } from '../../database/db.js';
import { LedgerRepository, type NewAdjustment } from './ledger.repository.js';

/**
 * Balances and opening balances, for the accounts module. It is apart from
 * TransactionsService, which needs the accounts module itself.
 */
@Injectable()
export class LedgerService {
  constructor(private readonly ledger: LedgerRepository) {}

  async getBalances(
    userId: string,
    accountIds: string[],
    tx?: Db,
  ): Promise<Map<string, number>> {
    const sums = await this.ledger.sumByAccount(userId, accountIds, tx);
    return new Map(accountIds.map((id) => [id, sums.get(id) ?? 0]));
  }

  recordOpeningBalance(adjustment: NewAdjustment, tx: Db): Promise<void> {
    return this.ledger.createAdjustment(adjustment, tx);
  }
}
