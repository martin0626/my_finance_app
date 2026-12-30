import {
  assertDifferentAccounts,
  resolveReceivedAmount,
} from './transfer-rules.js';

describe('resolveReceivedAmount', () => {
  const same = { amountMinor: 500, currency: 'EUR', receivedCurrency: 'EUR' };
  const cross = { ...same, receivedCurrency: 'USD' };

  it('receives what was sent in the same currency', () => {
    expect(resolveReceivedAmount(same)).toBe(500);
  });

  it('receives what the user says across currencies', () => {
    expect(resolveReceivedAmount({ ...cross, receivedAmountMinor: 533 })).toBe(
      533,
    );
  });

  it.each([
    ['received_amount_not_allowed', { ...same, receivedAmountMinor: 500 }],
    ['received_amount_required', cross],
  ])('refuses with %s', (code, amounts) => {
    expect(() => resolveReceivedAmount(amounts)).toThrow(
      expect.objectContaining({ code }),
    );
  });
});

describe('assertDifferentAccounts', () => {
  it('refuses a transfer from an account to itself', () => {
    expect(() =>
      assertDifferentAccounts({ fromAccountId: 'a', toAccountId: 'b' }),
    ).not.toThrow();
    expect(() =>
      assertDifferentAccounts({ fromAccountId: 'a', toAccountId: 'a' }),
    ).toThrow(expect.objectContaining({ code: 'transfer_same_account' }));
  });
});
