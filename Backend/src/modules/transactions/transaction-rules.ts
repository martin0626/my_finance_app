import { DomainError } from '../../common/domain-error.js';
import type { Transaction } from './transactions.schemas.js';

type Amounts = Pick<
  Transaction,
  'kind' | 'amountMinor' | 'currency' | 'original'
>;

/** The money rules for one transaction. The database checks the signs again. */
export function assertValidAmounts({
  kind,
  amountMinor,
  currency,
  original,
}: Amounts): void {
  if (kind === 'income' && amountMinor < 0) {
    throw new DomainError(
      'invalid',
      'income_must_be_positive',
      'The amount of an income must be positive',
    );
  }
  if (!original) return;
  if (Math.sign(original.amountMinor) !== Math.sign(amountMinor)) {
    throw new DomainError(
      'invalid',
      'original_sign_mismatch',
      'The original amount must have the same sign as the amount',
    );
  }
  if (original.currency === currency) {
    throw new DomainError(
      'invalid',
      'original_currency_same',
      "The original currency must differ from the account's currency",
    );
  }
}
