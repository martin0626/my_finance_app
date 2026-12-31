import type { CSSProperties } from 'react';
import styles from './Coin.module.scss';

interface CoinProps {
  day: string;
  /** From 0 to 1, or `undefined` for a day without spending. */
  size: number | undefined;
  isSelected: boolean;
}

/** A day in the calendar: more spending, a bigger coin. */
export function Coin({ day, size, isSelected }: CoinProps) {
  const style: CSSProperties & { '--amount': number } = {
    '--amount': size ?? 0,
  };
  return (
    <span
      className={styles.coin}
      data-look={isSelected ? 'selected' : size ? 'spent' : undefined}
      style={style}
    >
      {Number(day.slice(8))}
    </span>
  );
}
