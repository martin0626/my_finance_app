import {
  type AmountKey,
  fromAmountMinor,
  pressKey,
  toAmountMinor,
  toTyped,
} from './money';

describe('toAmountMinor', () => {
  it.each([
    ['20', 2, 2000],
    ['12.5', 2, 1250],
    ['12,50', 2, 1250],
    ['0.07', 2, 7],
    ['.5', 2, 50],
    ['12.', 2, 1200],
    ['007', 2, 700],
    [' 1 250,00 ', 2, 125_000],
    // As floats, these two times 100 aren't whole numbers.
    ['1.15', 2, 115],
    ['4.35', 2, 435],
    ['999999999.99', 2, 99_999_999_999],
    ['500', 0, 500],
    ['1.234', 3, 1234],
    ['0', 2, 0],
  ])('reads %j with %i decimals', (text, minorUnit, expected) => {
    expect(toAmountMinor(text, minorUnit)).toBe(expected);
  });

  it.each([
    ['', 2],
    ['abc', 2],
    ['-5', 2],
    ['1.234', 2],
    ['1,234.50', 2],
    ['5.0', 0],
    ['1e3', 2],
    ['1234567890', 2],
  ])('refuses %j with %i decimals', (text, minorUnit) => {
    expect(toAmountMinor(text, minorUnit)).toBeUndefined();
  });
});

it('keeps text that can still become an amount', () => {
  expect(toTyped('', 2)).toBe('');
  expect(toTyped('12,', 2)).toBe('12.');
  expect(toTyped(',', 2)).toBe('0.');
  expect(toTyped('12.345', 2)).toBeUndefined();
});

it('writes an amount as text to edit', () => {
  expect(fromAmountMinor(-3580, 2)).toBe('35.80');
  expect(fromAmountMinor(5, 2)).toBe('0.05');
  expect(fromAmountMinor(500, 0)).toBe('500');
});

describe('keypad', () => {
  const type = (keys: string, minorUnit = 2) =>
    [...keys].reduce(
      (typed, key) =>
        pressKey(typed, (key === '<' ? 'delete' : key) as AmountKey, minorUnit),
      '',
    );

  it.each([
    ['20', '20'],
    ['0012', '12'],
    ['.5', '0.5'],
    ['1..2', '1.2'],
    // The third decimal is ignored.
    ['12.345', '12.34'],
    ['12.3<<<', '1'],
    ['1<<', ''],
    ['1234567890', '123456789'],
  ])('turns the keys %s into %j', (keys, expected) => {
    expect(type(keys)).toBe(expected);
  });

  it('has no decimals for a currency without them', () => {
    expect(type('5.0', 0)).toBe('50');
  });
});
