import { convertAmount } from './conversion.js';

const EUR = { code: 'EUR', minorUnit: 2 };
const USD = { code: 'USD', minorUnit: 2 };
const GBP = { code: 'GBP', minorUnit: 2 };
const BGN = { code: 'BGN', minorUnit: 2 };

describe('convertAmount', () => {
  it.each([
    ['from EUR', 10_000, EUR, USD, 10_662],
    ['to EUR', 10_662, USD, EUR, 10_000],
    // 100.00 USD / 1.0662 * 0.83415 = 78.2358...
    ['between two others, through EUR', 10_000, USD, GBP, 7_824],
    ['BGN at its fixed rate', 195_583, BGN, EUR, 100_000],
    ['zero', 0, USD, EUR, 0],
    [
      'a tiny negative amount to a plain zero',
      -1,
      { ...BGN, minorUnit: 4 },
      EUR,
      0,
    ],
  ])('converts %s', (_, amount, from, to, expected) => {
    expect(convertAmount(amount, from, to)).toBe(expected);
  });

  it('leaves an amount in the same currency exactly as it is', () => {
    const amount = Number.MAX_SAFE_INTEGER;
    expect(convertAmount(amount, USD, USD)).toBe(amount);
  });

  it('rounds half away from zero, for income and expenses alike', () => {
    // 25.00 EUR = 26.655 USD
    expect(convertAmount(2_500, EUR, USD)).toBe(2_666);
    expect(convertAmount(-2_500, EUR, USD)).toBe(-2_666);
  });

  it('follows the number of decimals of each currency', () => {
    // As if USD had no decimals, like JPY.
    const whole = { ...USD, minorUnit: 0 };
    expect(convertAmount(10_000, EUR, whole)).toBe(107);
    expect(convertAmount(10_662, whole, EUR)).toBe(1_000_000);
  });

  it('stays exact for large amounts', () => {
    // Floats give 4_264_800_000_000_004.
    expect(convertAmount(4_000_000_000_000_003, EUR, USD)).toBe(
      4_264_800_000_000_003,
    );
  });

  it('refuses a result that JSON numbers cannot hold', () => {
    expect(() => convertAmount(Number.MAX_SAFE_INTEGER, EUR, USD)).toThrow(
      RangeError,
    );
  });

  it('refuses to guess a missing rate', () => {
    const JPY = { code: 'JPY', minorUnit: 0 };
    for (const [from, to] of [
      [JPY, EUR],
      [EUR, JPY],
    ] as const) {
      expect(() => convertAmount(100, from, to)).toThrow(
        expect.objectContaining({ code: 'exchange_rate_missing' }),
      );
    }
  });
});
