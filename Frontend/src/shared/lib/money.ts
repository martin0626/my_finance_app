// Typed amounts stay text until they are whole: "12." is on its way to "12.50".
// The text always has a point inside the app, whatever the user's language shows.

/** Enough for any real purchase, and far from the largest safe integer. */
const MAX_WHOLE_DIGITS = 9;

/**
 * What the user typed, if it can still become an amount: at most as many decimals
 * as the currency has. `undefined` when it can't, so the caller keeps the old text.
 */
export function toTyped(text: string, minorUnit: number): string | undefined {
  const typed = text.replaceAll(/\s/g, '').replace(',', '.');
  const [, whole = '', point = '', decimals = ''] =
    /^(\d*)(\.?)(\d*)$/.exec(typed) ?? [];
  if (typed !== whole + point + decimals) return undefined;
  if (point && minorUnit === 0) return undefined;
  if (decimals.length > minorUnit) return undefined;
  const plain = whole.replace(/^0+(?=\d)/, '');
  if (plain.length > MAX_WHOLE_DIGITS) return undefined;
  return (point ? plain || '0' : plain) + point + decimals;
}

/** Splits the text, because a float can't hold every amount of cents. */
export function toAmountMinor(
  typed: string,
  minorUnit: number,
): number | undefined {
  const valid = toTyped(typed, minorUnit);
  if (!valid) return undefined;
  const [whole = '', decimals = ''] = valid.split('.');
  return Number(whole + decimals.padEnd(minorUnit, '0'));
}

/** The text to edit an amount: 3580 cents are "35.80". Without its sign. */
export function fromAmountMinor(
  amountMinor: number,
  minorUnit: number,
): string {
  const digits = String(Math.abs(amountMinor)).padStart(minorUnit + 1, '0');
  const split = digits.length - minorUnit;
  return minorUnit === 0
    ? digits
    : `${digits.slice(0, split)}.${digits.slice(split)}`;
}

export type AmountKey = `${number}` | '.' | 'delete';

/** What the text becomes after a key of the keypad. */
export function pressKey(
  typed: string,
  key: AmountKey,
  minorUnit: number,
): string {
  if (key === 'delete') return typed.slice(0, -1);
  return toTyped(typed + key, minorUnit) ?? typed;
}
