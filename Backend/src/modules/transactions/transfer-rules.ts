import { DomainError } from '../../common/domain-error.js';
import type { Transfer } from './transfers.schemas.js';

export function assertDifferentAccounts({
  fromAccountId,
  toAccountId,
}: Pick<Transfer, 'fromAccountId' | 'toAccountId'>): void {
  if (fromAccountId === toAccountId) {
    throw new DomainError(
      'invalid',
      'transfer_same_account',
      'A transfer needs two different accounts',
    );
  }
}

type Amounts = Pick<
  Transfer,
  'amountMinor' | 'currency' | 'receivedCurrency'
> & { receivedAmountMinor?: number | undefined };

/**
 * The amount that arrives. In one currency it is what was sent, so the two
 * sides sum to zero. Across currencies the user says it: we never guess a rate.
 */
export function resolveReceivedAmount({
  amountMinor,
  currency,
  receivedAmountMinor,
  receivedCurrency,
}: Amounts): number {
  if (currency === receivedCurrency) {
    if (receivedAmountMinor !== undefined) {
      throw new DomainError(
        'invalid',
        'received_amount_not_allowed',
        'Accounts in the same currency send and receive the same amount',
      );
    }
    return amountMinor;
  }
  if (receivedAmountMinor === undefined) {
    throw new DomainError(
      'invalid',
      'received_amount_required',
      'Accounts in different currencies need the received amount too',
    );
  }
  return receivedAmountMinor;
}
