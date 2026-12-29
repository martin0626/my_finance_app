import { assertValidAmounts } from './transaction-rules.js';

describe('assertValidAmounts', () => {
  const expense = {
    kind: 'expense' as const,
    amountMinor: -1250,
    currency: 'EUR',
    original: null,
  };
  const usd = (amountMinor: number) => ({ amountMinor, currency: 'USD' });

  it.each([
    ['an expense', expense],
    ['a refund', { ...expense, amountMinor: 1250 }],
    ['an income', { ...expense, kind: 'income' as const, amountMinor: 1 }],
    ['a purchase abroad', { ...expense, original: usd(-1400) }],
    [
      'a refund from abroad',
      { ...expense, amountMinor: 1250, original: usd(1400) },
    ],
  ])('allows %s', (_, amounts) => {
    expect(() => assertValidAmounts(amounts)).not.toThrow();
  });

  it.each([
    ['income_must_be_positive', { ...expense, kind: 'income' as const }],
    ['original_sign_mismatch', { ...expense, original: usd(1400) }],
    [
      'original_currency_same',
      { ...expense, original: { amountMinor: -1250, currency: 'EUR' } },
    ],
  ])('refuses with %s', (code, amounts) => {
    expect(() => assertValidAmounts(amounts)).toThrow(
      expect.objectContaining({ code }),
    );
  });
});
