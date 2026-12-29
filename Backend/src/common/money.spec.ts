import {
  amountMinorSchema,
  currencyCodeSchema,
  formatAmountMinor,
  toAmountMinor,
} from './money.js';

describe('toAmountMinor', () => {
  it.each([0n, -1250n, BigInt(Number.MAX_SAFE_INTEGER)])(
    'converts %s exactly',
    (value) => {
      expect(BigInt(toAmountMinor(value))).toBe(value);
    },
  );

  it.each([
    BigInt(Number.MAX_SAFE_INTEGER) + 1n,
    BigInt(Number.MIN_SAFE_INTEGER) - 1n,
  ])('refuses %s, which a number cannot hold exactly', (value) => {
    expect(() => toAmountMinor(value)).toThrow(RangeError);
  });
});

describe('formatAmountMinor', () => {
  it.each([
    [1234, 2, '12.34'],
    [-1234, 2, '-12.34'],
    [5, 2, '0.05'],
    [-5, 2, '-0.05'],
    [0, 2, '0.00'],
    [1234, 0, '1234'],
    [-7, 0, '-7'],
    [0, 0, '0'],
    [1234, 3, '1.234'],
  ])('writes %i with %i decimals as %s', (amount, minorUnit, expected) => {
    expect(formatAmountMinor(amount, minorUnit)).toBe(expected);
  });
});

describe('amountMinorSchema', () => {
  it.each([1, -1, Number.MAX_SAFE_INTEGER])('accepts %d', (amount) => {
    expect(amountMinorSchema.safeParse(amount).success).toBe(true);
  });

  it.each([0, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, '100', null])(
    'refuses %s',
    (amount) => {
      expect(amountMinorSchema.safeParse(amount).success).toBe(false);
    },
  );
});

describe('currencyCodeSchema', () => {
  it.each(['eur', 'EURO', 'E1R', ''])('refuses "%s"', (code) => {
    expect(currencyCodeSchema.safeParse(code).success).toBe(false);
  });
});
